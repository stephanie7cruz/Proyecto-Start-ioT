package com.StartIot.StartIot.pedido;

import com.StartIot.StartIot.crm.CrmClient;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.util.*;
import java.util.regex.Pattern;

/**
 * Precio de cada línea del carrito, calculado en el servidor con el feed del CRM (?action=productos), el mismo que
 * muestra la tienda (IOT-CAT-06). Antes salía de la tabla producto, que dejó de actualizarse con IOT-CAT-03: el
 * cliente veía un precio y habría pagado otro.
 *
 * Caché corto (tienda.feed-ttl-ms, 5 min). Vencido, se vuelve a descargar; si el CRM falla, el pedido no se crea
 * (503) y el caché se descarta: no se cobra con precios viejos. No se usa catalogoEstado.version porque el CRM la
 * deja en 0, y un caché atado a ella no vencería nunca.
 */
@Component
public class Precios {

    private static final Logger log = LoggerFactory.getLogger(Precios.class);

    /**
     * slug = id del feed en minúsculas, como lo arma la tienda (desdeFeed). categoria: la agrupada de la tienda.
     * stock: existencias del feed; null si el CRM no las informa (BAJO PEDIDO).
     */
    public record Linea(String slug, String nombre, String categoria, BigDecimal precio, List<String> requiere, Integer stock) {}

    private final CrmClient crm;
    private final ObjectMapper mapper;
    private final long ttlMs;
    private Map<String, Linea> cache;
    private long descargadoEn;

    public Precios(CrmClient crm, ObjectMapper mapper, @Value("${tienda.feed-ttl-ms:300000}") long ttlMs) {
        this.crm = crm;
        this.mapper = mapper;
        this.ttlMs = ttlMs;
    }

    /** Productos vendibles del feed, por slug. 503 si el feed no responde y no hay caché vigente. */
    public synchronized Map<String, Linea> vigentes() {
        long ahora = System.currentTimeMillis();
        if (cache != null && ahora - descargadoEn < ttlMs) return cache;
        return actualizar();
    }

    /** Confirmar cada compra con el CRM aunque siga vigente la caché. */
    public synchronized Map<String, Linea> actualizar() {
        long ahora = System.currentTimeMillis();
        cache = null;
        try {
            JsonNode r = mapper.readTree(crm.get("productos"));
            JsonNode data = r.path("data");
            if (!r.path("success").asBoolean(false) || !data.isArray() || data.isEmpty()) throw new IllegalStateException("feed sin datos");
            Map<String, Linea> m = new HashMap<>();
            Set<String> vistos = new HashSet<>(), repetidos = new TreeSet<>();
            for (JsonNode p : data) {
                String id = p.path("id").asText("").trim().toLowerCase();
                if (id.isEmpty()) continue;
                // Id repetido: la ficha muestra la primera fila y aquí quedaría la última. No se vende ninguna.
                if (!vistos.add(id)) { repetidos.add(id); continue; }
                if (!p.path("precio").isNumber()) continue;
                // El CRM guarda decimales de su fórmula (721067.01): en COP se cobra el peso entero, igual que la tienda.
                BigDecimal precio = p.path("precio").decimalValue().setScale(0, RoundingMode.HALF_UP);
                // Sin precio, en 0 o menor a medio peso (queda en 0 al redondear): no se vende, ni en un carrito mixto.
                if (precio.signum() <= 0) continue;
                String nombre = p.path("nombre").asText("").trim();
                // El feed v27 no trae «requiere»; si el CRM lo agrega (CSV de ids), validarKits lo exige sin más cambios.
                List<String> requiere = Arrays.stream(p.path("requiere").asText("").split(","))
                        .map(s -> s.trim().toLowerCase()).filter(s -> !s.isEmpty()).toList();
                if ("AGOTADO".equalsIgnoreCase(p.path("disponibilidad").asText("").trim())) continue;
                JsonNode unidades = p.path("stock");
                if (p.hasNonNull("stock") && (!unidades.canConvertToInt() || unidades.decimalValue().stripTrailingZeros().scale() > 0)) continue;
                Integer stock = unidades.isNumber() ? unidades.intValue() : null;
                // 0 unidades informadas: agotado aunque no venga marcado AGOTADO (decisión de Cristian, 2026-12-21).
                if (stock != null && stock <= 0) continue;
                m.put(id, new Linea(id, nombre, categoriaDe(p.path("categoria").asText(""), nombre), precio, requiere, stock));
            }
            if (!repetidos.isEmpty()) {
                log.warn("Feed del CRM con ids repetidos; no se venden: {}", repetidos);
                m.keySet().removeAll(repetidos);
            }
            cache = Map.copyOf(m);
            descargadoEn = ahora;
            return cache;
        } catch (Exception e) {
            if (e instanceof InterruptedException) Thread.currentThread().interrupt();
            log.warn("Feed del CRM no disponible para precios: {}", e.getMessage());
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "No pudimos confirmar los precios del catálogo. Intenta de nuevo en unos minutos.");
        }
    }

    /** 400 si el producto no está en el feed (ausente, sin publicar o sin precio). */
    public static Linea de(Map<String, Linea> vigentes, String slug) {
        Linea l = vigentes.get(slug.trim().toLowerCase());
        if (l == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Producto no disponible: " + slug);
        return l;
    }

    /**
     * Copia de categoriaDe() de frontend/src/app/core/services/tienda.service.ts: las categorías del CRM son texto
     * libre y aquí hace falta distinguir GPS de ACCESORIO para validarKits. Si cambia allá, cambia aquí.
     */
    private static final List<Map.Entry<Pattern, String>> GRUPOS = List.of(
            Map.entry(Pattern.compile("^(GPS|RASTREO|GPS RASTREO|DISPOSITIVO DE (RASTREO|SEGUIMIENTO)|CANDADO GPS|COMBO MASCOTA|N/A)"), "GPS"),
            Map.entry(Pattern.compile("^(PLATAFORMA|SERVICIO|SIM ?CARD)"), "PLATAFORMA"),
            Map.entry(Pattern.compile("ELECTROIMAN|CONTROL DE ACCESO|CIERRA PUERTA|CONTROLES REMOTOS|FUENTE DE ALIMENTACION"), "ACCESO"),
            Map.entry(Pattern.compile("^CAMARA"), "CAMARA"),
            Map.entry(Pattern.compile("^SEGURIDAD ELECTRONICA"), "ACCESO"),
            Map.entry(Pattern.compile("^(ACCESORIO|CABLE|BATERIA)"), "ACCESORIO"));
    private static final Pattern ES_ACCESO = Pattern.compile("TARJETA DE PROXIMIDAD|\\bTAG\\b|BOTON DE SALIDA|CONTROL REMOTO");

    static String categoriaDe(String categoriaCrm, String nombre) {
        String c = sinTildes(categoriaCrm);
        String g = GRUPOS.stream().filter(e -> e.getKey().matcher(c).find()).map(Map.Entry::getValue).findFirst().orElse("MAS");
        return "ACCESORIO".equals(g) && ES_ACCESO.matcher(sinTildes(nombre)).find() ? "ACCESO" : g;
    }

    private static String sinTildes(String s) {
        return Normalizer.normalize(s == null ? "" : s, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toUpperCase().trim();
    }
}
