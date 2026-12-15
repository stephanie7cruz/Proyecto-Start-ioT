package com.StartIot.StartIot.crm;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;

/**
 * Puerta del CRM (Apps Script) para cambiar el catálogo del portal sin entrar al admin.
 * Protegida con X-Internal-Token (el mismo de /internal/tick).
 *  - POST /internal/catalogo-ai/sincronizar: el CRM acaba de guardar o publicar un módulo; se copia ya.
 *  - /internal/productos ya no existe (IOT-CAT-03): copiaba el catálogo físico a Postgres y dejaba dos fuentes de
 *    precios. La tienda lee el feed del CRM directamente.
 */
@RestController
@RequestMapping("/internal")
public class CatalogoInterno {

    private final CatalogoAi catalogoAi;
    private final String token;

    public CatalogoInterno(CatalogoAi catalogoAi, @Value("${app.internal-token:}") String token) {
        this.catalogoAi = catalogoAi;
        this.token = token;
    }

    @PostMapping("/catalogo-ai/sincronizar")
    public ResponseEntity<Map<String, Object>> sincronizarAi(@RequestHeader(value = "X-Internal-Token", required = false) String t) throws Exception {
        if (!autorizado(t)) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(Map.of("success", true, "modulos", catalogoAi.sincronizar()));
    }

    private boolean autorizado(String t) {
        return !token.isBlank() && t != null
                && MessageDigest.isEqual(token.getBytes(StandardCharsets.UTF_8), t.getBytes(StandardCharsets.UTF_8));
    }
}
