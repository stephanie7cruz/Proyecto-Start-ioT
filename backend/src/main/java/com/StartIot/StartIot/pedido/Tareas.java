package com.StartIot.StartIot.pedido;

import com.StartIot.StartIot.crm.CatalogoAi;
import com.StartIot.StartIot.crm.CrmClient;
import com.StartIot.StartIot.model.Tienda.CrmOutbox;
import com.StartIot.StartIot.repository.Repos.OutboxRepo;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

/**
 * Tareas periódicas: envía crm_outbox al CRM y sincroniza el catálogo de Start AI.
 * Sin Dropi desde IOT-CAT-03 (15 dic 2026): el catálogo físico es solo el feed del CRM y los despachos se
 * registran a mano en /admin/despachos; antes este tick sincronizaba productos y creaba órdenes en Dropi.
 * Corre cada hora en la instancia (Neon escala a cero: nada de ticks frecuentes) y también por Cloud Scheduler (POST /internal/tick) cuando Cloud Run escala a cero.
 */
@Component
@RestController
public class Tareas {

    private static final Logger log = LoggerFactory.getLogger(Tareas.class);
    private static final int MAX_INTENTOS = 10;

    private final OutboxRepo outbox;
    private final CrmClient crm;
    private final CatalogoAi catalogoAi;
    private final ObjectMapper mapper;
    private final String crmUrl;
    private final String internalToken;

    public Tareas(OutboxRepo outbox, CrmClient crm, CatalogoAi catalogoAi,
                  ObjectMapper mapper,
                  @Value("${crm.url:}") String crmUrl, @Value("${app.internal-token:}") String internalToken) {
        this.outbox = outbox;
        this.crm = crm;
        this.catalogoAi = catalogoAi;
        this.mapper = mapper;
        this.crmUrl = crmUrl;
        this.internalToken = internalToken;
    }

    @PostMapping("/internal/tick")
    public ResponseEntity<Map<String, Integer>> tickHttp(@RequestHeader(value = "X-Internal-Token", required = false) String token) {
        if (internalToken.isBlank() || token == null
                || !MessageDigest.isEqual(internalToken.getBytes(StandardCharsets.UTF_8), token.getBytes(StandardCharsets.UTF_8))) {
            return ResponseEntity.status(401).build();
        }
        return ResponseEntity.ok(tick());
    }

    @Scheduled(fixedDelayString = "${app.tick-ms:3600000}", initialDelay = 30000)
    public synchronized Map<String, Integer> tick() {
        return Map.of("crm", enviarOutbox(), "catalogoAi", sincronizarCatalogoAi());
    }

    int sincronizarCatalogoAi() {
        try {
            return catalogoAi.sincronizar();
        } catch (Exception e) {
            log.error("Sincronización del catálogo de Start AI con el CRM falló: {}", e.getMessage());
            return 0;
        }
    }

    int enviarOutbox() {
        if (crmUrl.isBlank()) return 0;
        int enviados = 0;
        for (CrmOutbox o : outbox.findTop50ByEnviadoEnIsNullAndIntentosLessThanOrderByIdAsc(MAX_INTENTOS)) {
            try {
                Map<String, Object> body = new HashMap<>(mapper.readValue(o.getPayload(), new TypeReference<Map<String, Object>>() {}));
                body.put("action", o.getAccion());
                String res = crm.post(body);
                if (!mapper.readTree(res).path("success").asBoolean(false)) throw new IllegalStateException("CRM: " + recorte(res));
                o.setEnviadoEn(Instant.now());
                o.setUltimoError(null);
                enviados++;
            } catch (Exception e) {
                o.setUltimoError(recorte(e.getMessage()));
                log.warn("Outbox {} {} falló (intento {}): {}", o.getAccion(), o.getCodigo(), o.getIntentos() + 1, e.getMessage());
            }
            o.setIntentos(o.getIntentos() + 1);
            outbox.save(o);
        }
        return enviados;
    }

    private static String recorte(String s) {
        return s == null ? null : s.substring(0, Math.min(480, s.length()));
    }
}
