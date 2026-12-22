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
 * Sincroniza con Dropi los productos del catálogo que tienen dropi_id (los favoritos cargados en V9): precio
 * sugerido, costo, stock, imagen y si está activo. Usa la API de integraciones de Dropi
 * (https://api.dropi.co/integrations, encabezado dropi-integration-key con el token, sin «Bearer») y consulta cada
 * producto por su id (GET /products/v2/{id}), así solo toca lo que ya está en la tienda. Sin DROPI_TOKEN no hace nada.
 */
@Component
public class DropiSync {

    static final String IMAGENES = "https://d39ru7awumhhs2.cloudfront.net/";
    private static final int PAGINA = 100;

    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final ObjectMapper mapper;
    private final ProductoRepo productos;
    private final String base;
    private final String token;
    private final String authHeader;

    public DropiSync(ObjectMapper mapper, ProductoRepo productos,
                     @Value("${dropi.integraciones-url:https://api.dropi.co/integrations}") String base,
                     @Value("${dropi.token:}") String token,
                     @Value("${dropi.auth-header:dropi-integration-key}") String authHeader) {
        this.mapper = mapper;
        this.productos = productos;
        this.base = base.replaceAll("/+$", "");
        this.token = token.trim();
        this.authHeader = authHeader;
    }

    public boolean configurado() {
        return !token.isBlank();
    }

    /**
     * Consulta en Dropi cada producto con dropi_id y lo actualiza. Devuelve cuántos actualizó.
     * Si Dropi rechaza la autenticación (401/403) se detiene en el primero, con la respuesta de Dropi en el error.
     * Un producto que Dropi ya no tiene (404) se despublica.
     */
    public int sincronizar() throws IOException, InterruptedException {
        if (!configurado()) return 0;
        int total = 0;
        for (Producto pr : productos.findByDropiIdIsNotNull()) {
            HttpRequest req = HttpRequest.newBuilder(URI.create(base + "/products/v2/" + pr.getDropiId()))
                    .timeout(Duration.ofSeconds(30))
                    .header("Accept", "application/json")
                    .header(authHeader, token)
                    .GET().build();
            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            int code = res.statusCode();
            if (code == 401 || code == 403) {
                throw new IOException("Dropi respondió HTTP " + code + " (autenticación): " + recorte(res.body()));
            }
            if (code == 404) {
                if (pr.isPublicado()) { pr.setPublicado(false); productos.save(pr); }
                continue;
            }
            if (code >= 300) throw new IOException("Dropi respondió HTTP " + code + " en " + pr.getDropiId() + ": " + recorte(res.body()));
            JsonNode p = producto(mapper.readTree(res.body()));
            if (p == null) throw new IOException("Respuesta de Dropi sin producto para " + pr.getDropiId() + ": " + recorte(res.body()));
            aplicar(p);
            total++;
        }
        return total;
    }

    /** El producto dentro de la respuesta: { objects: {…} }, { objects: [ {…} ] }, { data: {…} } o el objeto mismo. */
    public static JsonNode producto(JsonNode raiz) {
        for (String campo : new String[]{"objects", "data", "product"}) {
            JsonNode n = raiz.path(campo);
            if (n.isArray() && !n.isEmpty()) n = n.get(0);
            if (n.isObject() && n.has("id")) return n;
        }
        return raiz.isObject() && raiz.has("id") ? raiz : null;
    }

    private static String recorte(String s) {
        if (s == null) return "";
        String t = s.replaceAll("\\s+", " ");
        return t.length() > 300 ? t.substring(0, 300) + "…" : t;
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
        // Los existentes se publican o despublican según Dropi; los nuevos esperan al admin. Con costo informado (> 0),
        // solo se publica si el precio lo supera: al costo o por debajo se vendería sin margen o a pérdida.
        // Sin sale_price el costo queda en 0, como antes, y no se despublica por eso.
        boolean conMargen = costo.signum() <= 0 || pr.getPrecio().compareTo(costo) > 0;
        if (pr.getId() != null) pr.setPublicado(stock > 0 && p.path("active").asBoolean(true) && conMargen);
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
