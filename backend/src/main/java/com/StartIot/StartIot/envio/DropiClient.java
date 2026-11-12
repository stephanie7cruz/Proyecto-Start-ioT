package com.StartIot.StartIot.envio;

import com.StartIot.StartIot.model.Tienda.Pedido;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/**
 * Crea la orden en Dropi. Host, ruta y encabezado se confirman con el token de la tienda (Mis tiendas → API),
 * igual que en forge/commerce/dropi.py. Sin DROPI_TOKEN el envío queda POR_DESPACHAR y se despacha a mano desde /admin.
 */
@Component
public class DropiClient {

    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final ObjectMapper mapper;
    private final String baseUrl;
    private final String token;
    private final String ordersPath;
    private final String authHeader;

    public DropiClient(ObjectMapper mapper,
                       @Value("${dropi.base-url:}") String baseUrl,
                       @Value("${dropi.token:}") String token,
                       @Value("${dropi.orders-path:/orders/myorders}") String ordersPath,
                       @Value("${dropi.auth-header:dropi-integration-key}") String authHeader) {
        this.mapper = mapper;
        this.baseUrl = baseUrl.replaceAll("/+$", "");
        this.token = token;
        this.ordersPath = ordersPath;
        this.authHeader = authHeader;
    }

    public boolean configurado() {
        return !baseUrl.isBlank() && !token.isBlank();
    }

    /** Devuelve el id de la orden en Dropi. */
    public String crearOrden(Pedido p) throws IOException, InterruptedException {
        var c = p.getCliente();
        var d = p.getDireccion();
        Map<String, Object> body = Map.of(
                "external_id", p.getCodigo(),
                "name", c.getNombre(),
                "phone", c.getTelefono(),
                "email", c.getEmail(),
                "state", d.getDepartamento(),
                "city", d.getCiudad(),
                "dir", d.getLinea1() + (d.getLinea2() == null ? "" : " " + d.getLinea2()),
                "notes", d.getNotas() == null ? "" : d.getNotas(),
                "total_order", p.getTotal(),
                "products", p.getItems().stream()
                        .filter(i -> i.getProducto() != null)
                        .map(i -> Map.of(
                                "id", i.getProducto().getDropiId() == null ? i.getSlug() : i.getProducto().getDropiId(),
                                "quantity", i.getCantidad(),
                                "price", i.getPrecioUnitario()))
                        .toList());
        HttpRequest req = HttpRequest.newBuilder(URI.create(baseUrl + ordersPath))
                .timeout(Duration.ofSeconds(30))
                .header(authHeader, token)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)))
                .build();
        HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() >= 300) throw new IOException("Dropi respondió HTTP " + res.statusCode() + ": " + recorte(res.body()));
        JsonNode json = mapper.readTree(res.body());
        for (String ruta : List.of("objects/id", "data/id", "id")) {
            JsonNode n = json.at("/" + ruta);
            if (!n.isMissingNode()) return n.asText();
        }
        return "";
    }

    private static String recorte(String s) {
        return s == null ? "" : s.substring(0, Math.min(300, s.length()));
    }
}
