package com.StartIot.StartIot.envio;

import com.StartIot.StartIot.model.Tienda.Producto;
import com.StartIot.StartIot.repository.Repos.ProductoRepo;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;

/**
 * Sincroniza los favoritos de Dropi con el catálogo (docs: integracion_dropi_java_gcp.md): precio sugerido, costo,
 * stock, imagen y si está activo. Los favoritos nuevos entran sin publicar y con categoría MAS, para que el admin los
 * clasifique en /admin/catalogo. Sin DROPI_TOKEN no hace nada.
 */
@Component
public class DropiSync {

    static final String IMAGENES = "https://d39ru7awumhhs2.cloudfront.net/";
    private static final int PAGINA = 100;

    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final ObjectMapper mapper;
    private final ProductoRepo productos;
    private final String url;
    private final String token;

    public DropiSync(ObjectMapper mapper, ProductoRepo productos,
                     @Value("${dropi.catalogo-url:https://api.dropi.co/api/products/index}") String url,
                     @Value("${dropi.token:}") String token) {
        this.mapper = mapper;
        this.productos = productos;
        this.url = url;
        this.token = token;
    }

    public boolean configurado() {
        return !token.isBlank();
    }

    /** Recorre los favoritos de 100 en 100. Devuelve cuántos productos actualizó o creó. */
    public int sincronizar() throws IOException, InterruptedException {
        if (!configurado()) return 0;
        int total = 0;
        for (int inicio = 0; ; inicio += PAGINA) {
            Map<String, Object> body = Map.of("pageSize", PAGINA, "startData", inicio, "no_count", true,
                    "order_by", "id", "order_type", "desc", "favorite", true);
            HttpRequest req = HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(30))
                    .header("Content-Type", "application/json")
                    .header("x-authorization", "Bearer " + token)
                    .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body))).build();
            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() >= 300) throw new IOException("Dropi respondió HTTP " + res.statusCode());
            JsonNode objetos = mapper.readTree(res.body()).path("objects");
            for (JsonNode p : objetos) {
                aplicar(p);
                total++;
            }
            if (objetos.size() < PAGINA) return total;
        }
    }

    /** Aplica un producto de la respuesta de Dropi al catálogo. */
    @Transactional
    public Producto aplicar(JsonNode p) {
        String id = p.path("id").asText();
        Producto pr = productos.findFirstByDropiId(id).orElseGet(() -> {
            Producto n = new Producto();
            n.setSlug("d" + id);
            n.setDropiId(id);
            n.setNombre(p.path("name").asText());
            n.setDescripcion("Producto seleccionado de nuestro catálogo.");
            n.setCategoria("MAS");
            n.setActivos("");
            n.setCompatibles("");
            n.setOrigen("dropi");
            n.setPublicado(false); // nuevo: espera a que el admin le ponga categoría
            return n;
        });
        BigDecimal costo = new BigDecimal(p.path("sale_price").asText("0"));
        BigDecimal sugerido = new BigDecimal(p.path("suggested_price").asText("0"));
        pr.setCosto(costo);
        if (sugerido.signum() > 0) pr.setPrecio(sugerido);
        else if (pr.getPrecio() == null) pr.setPrecio(costo);
        int stock = stock(p);
        String imagen = imagen(p);
        if (imagen != null) pr.setImagen(imagen);
        String ciudad = p.path("warehouse_product").path(0).path("warehouse").path("city").path("name").asText("");
        pr.setSpecs((ciudad.isBlank() ? "" : "Despacho desde " + titulo(ciudad) + ",") + "Stock " + stock);
        // Los existentes se publican o despublican según Dropi; los nuevos esperan al admin.
        if (pr.getId() != null) pr.setPublicado(stock > 0 && p.path("active").asBoolean(true));
        return productos.save(pr);
    }

    static int stock(JsonNode p) {
        int s = 0;
        if ("VARIABLE".equals(p.path("type").asText())) {
            for (JsonNode v : p.path("variations"))
                for (JsonNode w : v.path("warehouse_product_variation")) s += w.path("stock").asInt();
            if (s == 0) s = p.path("stock").asInt(0);
        } else {
            for (JsonNode w : p.path("warehouse_product")) s += w.path("stock").asInt();
            if (s == 0 && p.path("warehouse_product").isEmpty()) s = p.path("stock").asInt(0);
        }
        return s;
    }

    static String imagen(JsonNode p) {
        String img = null;
        for (JsonNode g : p.path("gallery")) {
            String u = g.path("urlS3").asText("");
            if (u.isBlank()) continue;
            if (img == null || g.path("main").asBoolean(false)) img = IMAGENES + u;
        }
        return img;
    }

    private static String titulo(String s) {
        String t = s.toLowerCase();
        return t.isEmpty() ? t : Character.toUpperCase(t.charAt(0)) + t.substring(1);
    }
}
