package com.StartIot.StartIot.crm;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Catálogo de Start AI (módulos y combos) guardado en la tabla catalogo_ai.
 * La web lo lee de la base de datos; el CRM es donde se edita y {@link #sincronizar()} lo copia en cada tick.
 */
@Service
public class CatalogoAi {

    private final JdbcTemplate jdbc;
    private final CrmClient crm;
    private final ObjectMapper mapper;
    private final String crmUrl;

    public CatalogoAi(JdbcTemplate jdbc, CrmClient crm, ObjectMapper mapper, @Value("${crm.url:}") String crmUrl) {
        this.jdbc = jdbc;
        this.crm = crm;
        this.mapper = mapper;
        this.crmUrl = crmUrl;
    }

    /** {"success":true,"data":[módulos],"combos":[combos]} con la misma forma que devolvía el CRM. */
    public ObjectNode leer() {
        ObjectNode r = mapper.createObjectNode();
        r.put("success", true);
        ArrayNode data = r.putArray("data");
        ArrayNode combos = r.putArray("combos");
        jdbc.query("SELECT tipo, datos FROM catalogo_ai ORDER BY tipo, orden", rs -> {
            try {
                ("combo".equals(rs.getString(1)) ? combos : data).add(mapper.readTree(rs.getString(2)));
            } catch (Exception e) {
                throw new IllegalStateException("catalogo_ai con JSON inválido", e);
            }
        });
        return r;
    }

    /** IVA sobre la implementación (Colombia). */
    static final double IVA = 0.19;

    /**
     * Cotización de una propuesta, con precios de la base de datos (lo que mande el navegador no cuenta).
     * Por módulo: implementación = setupFee (o price si no tiene) × cantidad; mensualidad = monthlyFee × cantidad.
     * Módulos que no existen se ignoran.
     */
    public ObjectNode cotizar(JsonNode items) {
        java.util.Map<String, JsonNode> modulos = new java.util.HashMap<>();
        for (JsonNode m : leer().path("data")) modulos.put(m.path("idCatalogo").asText(), m);
        ObjectNode r = mapper.createObjectNode();
        ArrayNode lineas = r.putArray("lineas");
        long implementacion = 0, mensualidad = 0;
        if (items != null && items.isArray()) {
            for (JsonNode it : items) {
                JsonNode m = modulos.get(it.path("idCatalogo").asText());
                if (m == null) continue;
                int cantidad = Math.max(1, Math.min(99, it.path("cantidad").asInt(1)));
                long impl = (m.hasNonNull("setupFee") ? m.path("setupFee").asLong() : m.path("price").asLong()) * cantidad;
                long mes = m.path("monthlyFee").asLong(0) * cantidad;
                ObjectNode l = lineas.addObject();
                l.put("idCatalogo", m.path("idCatalogo").asText());
                l.put("nombre", m.path("name").asText());
                l.put("categoria", m.path("category").asText());
                l.put("cantidad", cantidad);
                l.put("implementacion", impl);
                l.put("mensualidad", mes);
                implementacion += impl;
                mensualidad += mes;
            }
        }
        long iva = Math.round(implementacion * IVA);
        r.put("implementacion", implementacion);
        r.put("iva", iva);
        r.put("total", implementacion + iva);
        r.put("mensualidad", mensualidad);
        return r;
    }

    /** Reemplaza el catálogo con lo publicado en el CRM. Si el CRM falla o viene vacío, deja lo que hay. */
    @Transactional
    public int sincronizar() throws Exception {
        if (crmUrl.isBlank()) return 0;
        JsonNode res = mapper.readTree(crm.get("listarProductosPublicados"));
        JsonNode data = res.path("data");
        if (!res.path("success").asBoolean(false) || !data.isArray() || data.isEmpty()) return 0;
        jdbc.update("DELETE FROM catalogo_ai");
        int n = 0;
        n += guardar("servicio", data, "idCatalogo");
        n += guardar("combo", res.path("combos"), "id");
        return n;
    }

    private int guardar(String tipo, JsonNode lista, String campoId) throws Exception {
        if (!lista.isArray()) return 0;
        int orden = 0;
        for (JsonNode item : lista) {
            String id = item.path(campoId).asText(item.path("id").asText(""));
            if (id.isBlank()) continue;
            jdbc.update("INSERT INTO catalogo_ai (tipo, id_catalogo, orden, datos) VALUES (?, ?, ?, ?)",
                    tipo, id, orden++, mapper.writeValueAsString(item));
        }
        return orden;
    }
}
