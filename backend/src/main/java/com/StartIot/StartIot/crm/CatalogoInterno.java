package com.StartIot.StartIot.crm;

import com.StartIot.StartIot.model.Tienda.Producto;
import com.StartIot.StartIot.repository.Repos.ProductoRepo;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Puerta del CRM (Apps Script) para cambiar el catálogo del portal sin entrar al admin.
 * Protegida con X-Internal-Token (el mismo de /internal/tick).
 *  - POST /internal/catalogo-ai/sincronizar: el CRM acaba de guardar o publicar un módulo; se copia ya.
 *  - GET  /internal/productos: todos los productos de la tienda (también los no publicados) para llenar la hoja.
 *  - POST /internal/productos: {"productos":[{slug, nombre?, precio?, descripcion?, publicado?, imagen?, ...}]}.
 *    Actualiza por slug; un campo ausente o null se deja como está. Un slug que no existe se reporta, no se crea.
 */
@RestController
@RequestMapping("/internal")
public class CatalogoInterno {

    private final ProductoRepo productos;
    private final CatalogoAi catalogoAi;
    private final String token;

    public CatalogoInterno(ProductoRepo productos, CatalogoAi catalogoAi, @Value("${app.internal-token:}") String token) {
        this.productos = productos;
        this.catalogoAi = catalogoAi;
        this.token = token;
    }

    @PostMapping("/catalogo-ai/sincronizar")
    public ResponseEntity<Map<String, Object>> sincronizarAi(@RequestHeader(value = "X-Internal-Token", required = false) String t) throws Exception {
        if (!autorizado(t)) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(Map.of("success", true, "modulos", catalogoAi.sincronizar()));
    }

    @GetMapping("/productos")
    public ResponseEntity<List<Map<String, Object>>> listar(@RequestHeader(value = "X-Internal-Token", required = false) String t) {
        if (!autorizado(t)) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        List<Map<String, Object>> out = new ArrayList<>();
        for (Producto p : productos.findAll()) {
            Map<String, Object> m = new java.util.LinkedHashMap<>();
            m.put("slug", p.getSlug());
            m.put("nombre", p.getNombre());
            m.put("precio", p.getPrecio());
            m.put("publicado", p.isPublicado());
            m.put("categoria", p.getCategoria());
            m.put("activos", p.getActivos());
            m.put("descripcion", p.getDescripcion());
            m.put("imagen", p.getImagen());
            m.put("specs", p.getSpecs());
            m.put("requiere", p.getRequiere());
            out.add(m);
        }
        out.sort((a, b) -> String.valueOf(a.get("slug")).compareTo(String.valueOf(b.get("slug"))));
        return ResponseEntity.ok(out);
    }

    @PostMapping("/productos")
    @Transactional
    public ResponseEntity<Map<String, Object>> actualizar(@RequestHeader(value = "X-Internal-Token", required = false) String t,
                                                          @RequestBody JsonNode body) {
        if (!autorizado(t)) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        int actualizados = 0;
        List<String> noEncontrados = new ArrayList<>();
        List<String> errores = new ArrayList<>();
        for (JsonNode n : body.path("productos")) {
            String slug = n.path("slug").asText("").trim();
            if (slug.isEmpty()) continue;
            Producto p = productos.findBySlugIgnoreCase(slug).orElse(null);
            if (p == null) { noEncontrados.add(slug); continue; }
            if (texto(n, "nombre") != null && !texto(n, "nombre").isBlank()) p.setNombre(texto(n, "nombre").trim());
            if (n.hasNonNull("precio")) {
                BigDecimal precio = new BigDecimal(n.get("precio").asText().replaceAll("[^0-9.]", ""));
                if (precio.signum() <= 0) { errores.add(slug + ": precio debe ser mayor que 0"); continue; }
                p.setPrecio(precio);
            }
            if (n.hasNonNull("publicado")) p.setPublicado(n.get("publicado").asBoolean());
            if (texto(n, "descripcion") != null) p.setDescripcion(texto(n, "descripcion"));
            if (texto(n, "imagen") != null) p.setImagen(texto(n, "imagen").isBlank() ? null : texto(n, "imagen").trim());
            if (texto(n, "categoria") != null && !texto(n, "categoria").isBlank()) p.setCategoria(texto(n, "categoria").trim().toUpperCase());
            if (texto(n, "activos") != null) p.setActivos(texto(n, "activos"));
            if (texto(n, "specs") != null) p.setSpecs(texto(n, "specs"));
            if (texto(n, "requiere") != null) p.setRequiere(texto(n, "requiere"));
            productos.save(p);
            actualizados++;
        }
        return ResponseEntity.ok(Map.of("success", errores.isEmpty(), "actualizados", actualizados, "noEncontrados", noEncontrados, "errores", errores));
    }

    private static String texto(JsonNode n, String campo) {
        return n.hasNonNull(campo) ? n.get(campo).asText() : null;
    }

    private boolean autorizado(String t) {
        return !token.isBlank() && t != null
                && MessageDigest.isEqual(token.getBytes(StandardCharsets.UTF_8), t.getBytes(StandardCharsets.UTF_8));
    }
}
