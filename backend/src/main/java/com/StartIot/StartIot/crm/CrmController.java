package com.StartIot.StartIot.crm;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.StartIot.StartIot.pedido.PedidoService;

import java.util.Map;

// Puerta del front hacia el CRM: el navegador ya no habla con Apps Script.
@RestController
@RequestMapping("/api")
public class CrmController {

    private static final Logger log = LoggerFactory.getLogger(CrmController.class);
    private static final String ERROR_CRM = "{\"success\":false,\"error\":\"No fue posible comunicarse con el CRM.\"}";

    private final CrmClient crm;
    private final Outbox outbox;

    public CrmController(CrmClient crm, Outbox outbox) {
        this.crm = crm;
        this.outbox = outbox;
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

    // Lead (cotización de /billing, contacto, diagnóstico): va por crm_outbox, así no se pierde si el CRM está caído.
    @PostMapping(value = "/leads", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> crearLead(@RequestBody Map<String, Object> lead) {
        // Empresa opcional: las personas naturales no tienen (el CRM ya no crea cuentas "Persona natural").
        for (String campo : new String[]{"contacto", "email"}) {
            Object valor = lead.get(campo);
            if (valor == null || valor.toString().isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("success", false, "error", "El campo " + campo + " es obligatorio."));
            }
        }
        if (!lead.get("email").toString().matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", "Email con formato inválido."));
        }
        lead.remove("apiKey");
        lead.remove("action");
        String codigo = PedidoService.codigo("LEAD-", 8);
        outbox.encolar("crearLead", codigo, lead);
        return ResponseEntity.ok(Map.of("success", true, "id", codigo, "message", "Recibimos tu solicitud."));
    }
}
