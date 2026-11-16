package com.StartIot.StartIot.crm;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

// Puerta del front hacia el CRM: el navegador ya no habla con Apps Script.
@RestController
@RequestMapping("/api")
public class CrmController {

    private static final Logger log = LoggerFactory.getLogger(CrmController.class);
    private static final String ERROR_CRM = "{\"success\":false,\"error\":\"No fue posible comunicarse con el CRM.\"}";

    private final CrmClient crm;

    public CrmController(CrmClient crm) {
        this.crm = crm;
    }

    // Catálogo de servicios de automatización publicado en el CRM
    @GetMapping(value = "/catalogo/servicios", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> servicios() {
        try {
            return ResponseEntity.ok(crm.get("listarProductosPublicados"));
        } catch (Exception e) {
            log.error("Error consultando catálogo en el CRM", e);
            return ResponseEntity.status(502).body(ERROR_CRM);
        }
    }

    // Solicitud de cotización (lead) desde /billing
    @PostMapping(value = "/leads", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> crearLead(@RequestBody Map<String, Object> lead) {
        // Empresa opcional: las personas naturales no tienen (el CRM ya no crea cuentas "Persona natural").
        for (String campo : new String[]{"contacto", "email"}) {
            Object valor = lead.get(campo);
            if (valor == null || valor.toString().isBlank()) {
                return ResponseEntity.badRequest()
                        .body("{\"success\":false,\"error\":\"El campo " + campo + " es obligatorio.\"}");
            }
        }
        lead.remove("apiKey");
        try {
            return ResponseEntity.ok(crm.post(lead));
        } catch (Exception e) {
            log.error("Error enviando lead al CRM", e);
            return ResponseEntity.status(502).body(ERROR_CRM);
        }
    }
}
