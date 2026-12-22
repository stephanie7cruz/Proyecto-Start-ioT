package com.StartIot.StartIot.pedido;

import com.StartIot.StartIot.model.Tienda.KitConfigurado;
import com.StartIot.StartIot.model.Tienda.MediaAsset;
import com.StartIot.StartIot.model.Tienda.Producto;
import com.StartIot.StartIot.pago.Wompi;
import com.StartIot.StartIot.repository.Repos.KitRepo;
import com.StartIot.StartIot.repository.Repos.MediaRepo;
import com.StartIot.StartIot.repository.Repos.ProductoRepo;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/** API pública de la tienda: catálogo, checkout, seguimiento, kits y webhook de Wompi. */
@RestController
@RequestMapping("/api")
public class TiendaController {

    private static final Logger log = LoggerFactory.getLogger(TiendaController.class);

    private final ProductoRepo productos;
    private final MediaRepo media;
    private final KitRepo kits;
    private final PedidoService pedidos;
    private final Precios precios;
    private final Wompi wompi;
    private final ObjectMapper mapper;
    private final com.StartIot.StartIot.crm.Outbox outbox;

    public TiendaController(ProductoRepo productos, MediaRepo media, KitRepo kits, PedidoService pedidos,
                            Precios precios, Wompi wompi, ObjectMapper mapper, com.StartIot.StartIot.crm.Outbox outbox) {
        this.productos = productos;
        this.media = media;
        this.kits = kits;
        this.pedidos = pedidos;
        this.precios = precios;
        this.wompi = wompi;
        this.mapper = mapper;
        this.outbox = outbox;
    }

    public record ProductoOut(Producto producto, List<MediaAsset> medios) {}

    @GetMapping("/tienda/productos")
    public ResponseEntity<List<Producto>> catalogo() {
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(Duration.ofMinutes(1)).cachePublic())
                .body(productos.findByPublicadoTrueOrderByCategoriaDescNombreAsc());
    }

    @GetMapping("/tienda/productos/{slug}")
    public ProductoOut producto(@PathVariable String slug) {
        Producto p = productos.findBySlugIgnoreCase(slug).filter(Producto::isPublicado)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Producto no encontrado"));
        return new ProductoOut(p, media.findByProductoIdAndEstado(p.getId(), "APROBADO"));
    }

    @PostMapping("/pedidos")
    public ResponseEntity<Dto.CheckoutOut> checkout(@Valid @RequestBody Dto.CheckoutIn in, java.security.Principal usuario) {
        // SecurityConfig exige sesión: el pedido queda a nombre de la cuenta para seguirlo en /cuenta.
        return ResponseEntity.status(HttpStatus.CREATED).body(pedidos.crear(in, usuario.getName()));
    }

    /** Reintentar el pago de un pedido pendiente o rechazado (no crea otro pedido). */
    @PostMapping("/pedidos/{codigo}/pago")
    public Dto.CheckoutOut reintentarPago(@PathVariable String codigo, org.springframework.security.core.Authentication auth) {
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

    /** Guarda un kit del configurador para retomarlo o cotizarlo. */
    @PostMapping("/kits")
    public ResponseEntity<Map<String, Object>> guardarKit(@Valid @RequestBody Dto.KitIn in) throws Exception {
        BigDecimal total = BigDecimal.ZERO;
        for (Dto.ItemIn i : in.items()) total = total.add(precios.precio(i.slug()).precio().multiply(BigDecimal.valueOf(i.cantidad())));
        KitConfigurado k = new KitConfigurado();
        k.setCodigo(PedidoService.codigo("KIT-", 6));
        k.setLinea(in.linea());
        k.setActivo(in.activo());
        k.setItems(mapper.writeValueAsString(in.items()));
        k.setTotal(total);
        // Sin autorización expresa el correo ni se guarda ni va al CRM (la web actual no lo envía).
        boolean conCorreo = in.email() != null && !in.email().isBlank() && Boolean.TRUE.equals(in.aceptaDatos());
        k.setEmail(conCorreo ? in.email() : null);
        kits.save(k);
        if (conCorreo) {
            outbox.contacto(in.linea(), "kit", in.email(), in.email().trim().toLowerCase(), null,
                    Map.of("detalle", "Kit " + k.getCodigo() + " · " + in.activo() + " · $" + total.toPlainString() + " · "
                            + in.items().stream().map(i -> i.cantidad() + "x " + i.slug()).collect(java.util.stream.Collectors.joining(", "))));
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("codigo", k.getCodigo(), "total", total));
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
