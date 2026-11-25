package com.StartIot.StartIot.crm;

import com.StartIot.StartIot.model.Tienda.CrmOutbox;
import com.StartIot.StartIot.pedido.PedidoService;
import com.StartIot.StartIot.repository.Repos.OutboxRepo;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Todo lo que va al CRM pasa por crm_outbox: si el CRM está caído no se pierde nada, Tareas lo reintenta.
 * Acciones: crearLead (cotizaciones y contacto), registrarContacto (registros por línea), registrarPedido.
 */
@Component
public class Outbox {

    private final OutboxRepo repo;
    private final ObjectMapper mapper;

    public Outbox(OutboxRepo repo, ObjectMapper mapper) {
        this.repo = repo;
        this.mapper = mapper;
    }

    public void encolar(String accion, String codigo, Map<String, ?> payload) {
        CrmOutbox o = new CrmOutbox();
        o.setAccion(accion);
        o.setCodigo(codigo);
        try {
            o.setPayload(mapper.writeValueAsString(payload));
        } catch (JsonProcessingException e) {
            throw new IllegalArgumentException(e);
        }
        repo.save(o);
    }

    /** Contacto de una línea (hoja RegistrosLineas del CRM). Devuelve el código REG- con el que se registra. */
    public String contacto(String linea, String tipo, String nombre, String email, String telefono, Map<String, ?> extra) {
        String codigo = PedidoService.codigo("REG-", 8);
        Map<String, Object> p = new LinkedHashMap<>();
        p.put("codigo", codigo);
        p.put("linea", linea);
        p.put("tipo", tipo);
        p.put("nombre", nombre);
        p.put("email", email);
        p.put("telefono", telefono);
        if (extra != null) p.putAll(extra);
        encolar("registrarContacto", codigo, p);
        return codigo;
    }
}
