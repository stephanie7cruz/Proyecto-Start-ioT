package com.StartIot.StartIot.crm;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.StartIot.StartIot.Limites;
import com.StartIot.StartIot.Origen;
import com.StartIot.StartIot.pedido.PedidoService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;

import java.util.Map;

// Puerta del front hacia el CRM: el navegador ya no habla con Apps Script.
@RestController
@RequestMapping("/api")
public class CrmController {

    private final Outbox outbox;
    private final CatalogoAi catalogoAi;
    private final ObjectMapper mapper;
    private final Limites limites;
    private final Origen origen;
    @Value("${leads.max-origen:10}") private int maxLeads;
    @Value("${leads.exigir-autorizacion:false}") private boolean exigirAutorizacion;

    public CrmController(Outbox outbox, CatalogoAi catalogoAi, ObjectMapper mapper, Limites limites, Origen origen) {
        this.limites = limites;
        this.origen = origen;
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
    public ResponseEntity<Map<String, Object>> crearLead(@RequestBody Map<String, Object> lead, HttpServletRequest request) {
        // Ley 1581: autorización previa y expresa; se conserva en el payload como prueba. Transición: la web publicada
        // no envía el campo, así que solo se exige con leads.exigir-autorizacion=true (ver docs/DESPLIEGUE_STAGING.md).
        // Un valor distinto de true (false, "true", 1) se rechaza siempre.
        Object acepta = lead.get("aceptaDatos");
        if ((acepta != null || exigirAutorizacion) && !Boolean.TRUE.equals(acepta))
            return ResponseEntity.badRequest().body(Map.of("success", false, "error", "Debes autorizar el tratamiento de datos."));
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
        if (!limites.usar("leads:" + origen.de(request), maxLeads))
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(Map.of("success", false, "error", "Demasiadas solicitudes. Intenta más tarde."));
        String codigo = PedidoService.codigo("LEAD-", 8);
        outbox.encolar("crearLead", codigo, lead);
        return ResponseEntity.ok(Map.of("success", true, "id", codigo, "message", "Recibimos tu solicitud."));
    }
}
