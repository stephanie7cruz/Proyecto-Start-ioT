package com.StartIot.StartIot.pedido;

import com.StartIot.StartIot.pago.Wompi;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/**
 * API pública de la tienda: checkout, seguimiento y webhook de Wompi.
 * Sin catálogo (IOT-CAT-03, 15 dic 2026): /api/tienda/productos y /api/kits leían la tabla producto, una segunda
 * fuente de nombres y precios. El catálogo es solo el feed del CRM y los kits se guardan en el navegador.
 */
@RestController
@RequestMapping("/api")
public class TiendaController {

    private static final Logger log = LoggerFactory.getLogger(TiendaController.class);

    private final PedidoService pedidos;
    private final Wompi wompi;
    /** Pago en línea. Apagado hasta que Cristian lo habilite: hoy no hay pasarela aprobada (IOT-CAT-03). */
    private boolean checkoutHabilitado; // no final: las pruebas lo apagan para verificar el bloqueo

    public TiendaController(PedidoService pedidos, Wompi wompi, @Value("${app.checkout-habilitado:false}") boolean checkoutHabilitado) {
        this.pedidos = pedidos;
        this.wompi = wompi;
        this.checkoutHabilitado = checkoutHabilitado;
    }

    private void exigirCheckout() {
        if (!checkoutHabilitado) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "El pago en línea aún no está habilitado.");
    }

    @PostMapping("/pedidos")
    public ResponseEntity<Dto.CheckoutOut> checkout(@Valid @RequestBody Dto.CheckoutIn in, java.security.Principal usuario) {
        exigirCheckout();
        // SecurityConfig exige sesión: el pedido queda a nombre de la cuenta para seguirlo en /cuenta.
        return ResponseEntity.status(HttpStatus.CREATED).body(pedidos.crear(in, usuario.getName()));
    }

    /** Reintentar el pago de un pedido pendiente o rechazado (no crea otro pedido). */
    @PostMapping("/pedidos/{codigo}/pago")
    public Dto.CheckoutOut reintentarPago(@PathVariable String codigo, org.springframework.security.core.Authentication auth) {
        exigirCheckout();
        pedidos.verificarDueno(codigo, auth.getName(), esAdmin(auth));
        return pedidos.reintentarPago(codigo);
    }

    @GetMapping("/pedidos/{codigo}")
    public Dto.SeguimientoOut seguimiento(@PathVariable String codigo, org.springframework.security.core.Authentication auth) {
        pedidos.verificarDueno(codigo, auth.getName(), esAdmin(auth));
        return pedidos.seguimiento(codigo);
    }

    private static boolean esAdmin(org.springframework.security.core.Authentication auth) {
        return auth.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }

    /** Mis pedidos: los hechos con la sesión de este correo (JWT). Requiere estar autenticado (regla general de SecurityConfig). */
    @GetMapping("/cuenta/pedidos")
    public java.util.List<Dto.SeguimientoOut> misPedidos(java.security.Principal usuario) {
        return pedidos.delCliente(usuario.getName());
    }

    /** Dirección del último pedido de la cuenta, para prellenar el checkout. */
    @GetMapping("/cuenta/direccion")
    public java.util.Map<String, String> ultimaDireccion(java.security.Principal usuario) {
        return pedidos.ultimaDireccion(usuario.getName());
    }

    /** Webhook de eventos Wompi. Responde 200 a todo evento firmado para que Wompi no reintente sin fin. */
    @PostMapping("/pagos/wompi/eventos")
    public ResponseEntity<Void> eventoWompi(@RequestBody JsonNode evento) {
        if (!wompi.eventoValido(evento)) {
            log.warn("Evento Wompi con firma inválida");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        if ("transaction.updated".equals(evento.path("event").asText()) && !pedidos.aplicarEventoWompi(evento)) {
            log.warn("Evento Wompi ignorado: {}", evento.path("data").path("transaction").path("reference").asText());
        }
        return ResponseEntity.ok().build();
    }
}
