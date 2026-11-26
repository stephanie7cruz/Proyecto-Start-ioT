package com.StartIot.StartIot.crm;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.StartIot.StartIot.pedido.PedidoService;

import java.util.Map;

// Puerta del front hacia el CRM: el navegador ya no habla con Apps Script.
@RestController
@RequestMapping("/api")
public class CrmController {

    private final Outbox outbox;
    private final CatalogoAi catalogoAi;
    private final ObjectMapper mapper;

    public CrmController(Outbox outbox, CatalogoAi catalogoAi, ObjectMapper mapper) {
        this.outbox = outbox;
        this.catalogoAi = catalogoAi;
        this.mapper = mapper;
    }

    // Catálogo de Start AI (módulos y combos)
    @GetMapping(value = "/catalogo/servicios", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ObjectNode> servicios() {
        // Sale de la base de datos (tabla catalogo_ai); el CRM se copia allí en cada tick (CatalogoAi.sincronizar).
        return ResponseEntity.ok(catalogoAi.leer());
    }

    // Cotización de la propuesta de Start AI: {"items":[{"idCatalogo":"ANG-01","cantidad":1}]}
    @PostMapping(value = "/catalogo/cotizar", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ObjectNode> cotizar(@RequestBody JsonNode body) {
        return ResponseEntity.ok(catalogoAi.cotizar(body.path("items")));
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
        // La cotización la calcula el servidor con los precios de la base de datos, no el navegador.
        if (lead.get("productos") instanceof java.util.List<?> productos && !productos.isEmpty()) {
            ObjectNode c = catalogoAi.cotizar(mapper.valueToTree(productos));
            lead.put("productos", mapper.convertValue(c.path("lineas"), java.util.List.class));
            lead.put("resumenCotizacion", Map.of("implementacion", c.path("implementacion").asLong(), "iva", c.path("iva").asLong(),
                    "total", c.path("total").asLong(), "mensualidad", c.path("mensualidad").asLong()));
            lead.put("presupuestoEstimado", c.path("total").asLong());
        }
        String codigo = PedidoService.codigo("LEAD-", 8);
        outbox.encolar("crearLead", codigo, lead);
        return ResponseEntity.ok(Map.of("success", true, "id", codigo, "message", "Recibimos tu solicitud."));
    }
}
