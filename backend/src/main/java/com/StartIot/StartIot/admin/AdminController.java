package com.StartIot.StartIot.admin;

import com.StartIot.StartIot.model.Tienda.*;
import com.StartIot.StartIot.pedido.PedidoService;
import com.StartIot.StartIot.repository.Repos.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** /api/admin/** (rol ADMIN, ver SecurityConfig). Alimenta las 7 vistas de /admin del portal. */
@RestController
@RequestMapping("/api/admin")
@Transactional // open-in-view está apagado: las filas leen relaciones perezosas
public class AdminController {

    private final PedidoRepo pedidos;
    private final PagoRepo pagos;
    private final EnvioRepo envios;
    private final GastoRepo gastos;
    private final ProductoRepo productos;
    private final MediaRepo media;
    private final OutboxRepo outbox;
    private final PedidoService servicio;

    public AdminController(PedidoRepo pedidos, PagoRepo pagos, EnvioRepo envios, GastoRepo gastos,
                           ProductoRepo productos, MediaRepo media, OutboxRepo outbox, PedidoService servicio) {
        this.pedidos = pedidos;
        this.pagos = pagos;
        this.envios = envios;
        this.gastos = gastos;
        this.productos = productos;
        this.media = media;
        this.outbox = outbox;
        this.servicio = servicio;
    }

    @GetMapping("/resumen")
    public Map<String, Object> resumen() {
        Map<String, Object> r = new LinkedHashMap<>();
        Map<String, Long> estados = new LinkedHashMap<>();
        for (EstadoPedido e : EstadoPedido.values()) estados.put(e.name(), pedidos.countByEstado(e));
        BigDecimal ventas = pedidos.ventas();
        BigDecimal costo = pedidos.costoVendido();
        BigDecimal gasto = gastos.total();
        r.put("pedidosPorEstado", estados);
        r.put("ventas", ventas);
        r.put("costoVendido", costo);
        r.put("gastos", gasto);
        r.put("utilidad", ventas.subtract(costo).subtract(gasto));
        r.put("porDespachar", envios.findByEstado(Envio.POR_DESPACHAR).size());
        r.put("enviosConError", envios.findByEstado("ERROR").size());
        r.put("crmPendientes", outbox.findTop50ByEnviadoEnIsNullAndIntentosLessThanOrderByIdAsc(Integer.MAX_VALUE).size());
        return r;
    }

    public record PedidoFila(String codigo, String estado, String cliente, String email, String telefono, String ciudad,
                             BigDecimal total, int items, Instant creadoEn) {}

    @GetMapping("/pedidos")
    public List<PedidoFila> listaPedidos() {
        return servicio.recientes().stream().map(p -> new PedidoFila(p.getCodigo(), p.getEstado().name(),
                p.getCliente().getNombre(), p.getCliente().getEmail(), p.getCliente().getTelefono(),
                p.getDireccion().getCiudad(), p.getTotal(), p.getItems().stream().mapToInt(PedidoItem::getCantidad).sum(),
                p.getCreadoEn())).toList();
    }

    public record EnvioFila(String codigo, String estado, String transportadora, String guia, String ordenExterna,
                            String ciudad, String direccion, Instant actualizadoEn) {}

    @GetMapping("/envios")
    public List<EnvioFila> listaEnvios() {
        return envios.findTop200ByOrderByActualizadoEnDesc().stream().map(e -> new EnvioFila(e.getPedido().getCodigo(),
                e.getEstado(), e.getTransportadora(), e.getGuia(), e.getOrdenExterna(), e.getPedido().getDireccion().getCiudad(),
                e.getPedido().getDireccion().getLinea1(), e.getActualizadoEn())).toList();
    }

    public record EnvioIn(@Pattern(regexp = "POR_DESPACHAR|DESPACHADO|ENTREGADO|NOVEDAD|ERROR") String estado,
                          @Size(max = 80) String transportadora, @Size(max = 80) String guia) {}

    @PutMapping("/pedidos/{codigo}/envio")
    public void actualizarEnvio(@PathVariable String codigo, @Valid @RequestBody EnvioIn in) {
        servicio.actualizarEnvio(codigo, in.estado(), in.transportadora(), in.guia(), null);
    }

    public record PagoFila(String codigo, String referencia, BigDecimal monto, String estado, String metodo,
                           String transaccionId, Instant creadoEn) {}

    @GetMapping("/pagos")
    public List<PagoFila> listaPagos() {
        return pagos.findTop200ByOrderByCreadoEnDesc().stream().map(p -> new PagoFila(p.getPedido().getCodigo(),
                p.getReferencia(), BigDecimal.valueOf(p.getMontoCentavos(), 2), p.getEstado(), p.getMetodo(),
                p.getTransaccionId(), p.getCreadoEn())).toList();
    }

    @GetMapping("/gastos")
    public List<Gasto> listaGastos() {
        return gastos.findAllByOrderByFechaDesc();
    }

    public record GastoIn(@NotNull LocalDate fecha, @NotBlank @Size(max = 60) String categoria,
                          @Size(max = 300) String descripcion, @NotNull @PositiveOrZero BigDecimal monto) {}

    @PostMapping("/gastos")
    @ResponseStatus(HttpStatus.CREATED)
    public Gasto crearGasto(@Valid @RequestBody GastoIn in) {
        Gasto g = new Gasto();
        g.setFecha(in.fecha());
        g.setCategoria(in.categoria());
        g.setDescripcion(in.descripcion());
        g.setMonto(in.monto());
        return gastos.save(g);
    }

    @DeleteMapping("/gastos/{id}")
    public void borrarGasto(@PathVariable Long id) {
        gastos.deleteById(id);
    }

    public record ProductoAdmin(Long id, String slug, String nombre, String descripcion, String categoria, String activos,
                                String requiere, String origen, BigDecimal precio, BigDecimal costo, String dropiId,
                                boolean publicado, String imagen) {
        static ProductoAdmin de(Producto p) {
            return new ProductoAdmin(p.getId(), p.getSlug(), p.getNombre(), p.getDescripcion(), p.getCategoria(), p.getActivos(),
                    p.getRequiere(), p.getOrigen(), p.getPrecio(), p.getCosto(), p.getDropiId(), p.isPublicado(), p.getImagen());
        }
    }

    @GetMapping("/productos")
    public List<ProductoAdmin> listaProductos() {
        return productos.findAll().stream().map(ProductoAdmin::de).toList();
    }

    /**
     * Edición parcial. Reemplazar un mock por Dropi = mandar dropiId (con nombre, precio e imagen del proveedor):
     * el producto conserva su slug, su lugar en «Crea tu escudo», sus requisitos y su manual, y pasa a origen dropi.
     */
    public record ProductoIn(@PositiveOrZero BigDecimal precio, @PositiveOrZero BigDecimal costo,
                             @Size(max = 80) String dropiId, Boolean publicado,
                             @Size(max = 500) @Pattern(regexp = "(https://[^\\s]+)?") String imagen,
                             @Size(max = 160) String nombre, @Size(max = 1000) String descripcion,
                             @Pattern(regexp = "GPS|ACCESORIO|CAMARA|ACCESO|CERRADURA|TELEPORTERO|SENSOR|ALARMA|COMPLEMENTO|CORTE|IA|MAS") String categoria,
                             @Size(max = 200) @Pattern(regexp = "[a-z,]*") String activos,
                             @Size(max = 500) @Pattern(regexp = "[a-z0-9,-]*") String requiere) {}

    @PatchMapping("/productos/{id}")
    public ProductoAdmin editarProducto(@PathVariable Long id, @Valid @RequestBody ProductoIn in) {
        Producto p = productos.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (in.precio() != null) p.setPrecio(in.precio());
        if (in.costo() != null) p.setCosto(in.costo());
        if (in.dropiId() != null && !in.dropiId().isBlank()) {
            p.setDropiId(in.dropiId().trim());
            p.setOrigen("dropi");
        }
        if (in.publicado() != null) p.setPublicado(in.publicado());
        if (in.imagen() != null) p.setImagen(in.imagen().isBlank() ? null : in.imagen());
        if (in.nombre() != null && !in.nombre().isBlank()) p.setNombre(in.nombre().trim());
        if (in.descripcion() != null) p.setDescripcion(in.descripcion());
        if (in.categoria() != null) p.setCategoria(in.categoria());
        if (in.activos() != null) p.setActivos(in.activos());
        if (in.requiere() != null) p.setRequiere(in.requiere());
        productos.save(p);
        return ProductoAdmin.de(p);
    }

    /** Alta de productos (electroimanes, cámaras, alarmas… que se venden por Dropi). */
    public record ProductoNuevo(
            @NotBlank @Pattern(regexp = "[a-z0-9][a-z0-9-]{1,79}") String slug,
            @NotBlank @Size(max = 160) String nombre,
            @Size(max = 1000) String descripcion,
            @NotBlank @Pattern(regexp = "GPS|ACCESORIO|CAMARA|ACCESO|CERRADURA|TELEPORTERO|SENSOR|ALARMA|COMPLEMENTO|CORTE|IA|MAS") String categoria,
            @Size(max = 200) @Pattern(regexp = "[a-z,]*") String activos,
            @NotNull @Positive BigDecimal precio,
            @PositiveOrZero BigDecimal costo,
            @Size(max = 500) @Pattern(regexp = "(https://[^\\s]+)?") String imagen,
            @Size(max = 1000) String specs,
            @Size(max = 500) @Pattern(regexp = "[a-z0-9,-]*") String compatibles,
            @Size(max = 80) String dropiId,
            Boolean publicado,
            @Size(max = 500) @Pattern(regexp = "[a-z0-9,-]*") String requiere) {}

    @PostMapping("/productos")
    @ResponseStatus(HttpStatus.CREATED)
    public ProductoAdmin crearProducto(@Valid @RequestBody ProductoNuevo in) {
        if (productos.findBySlugIgnoreCase(in.slug()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un producto con el slug " + in.slug());
        }
        Producto p = new Producto();
        p.setSlug(in.slug());
        p.setNombre(in.nombre().trim());
        p.setDescripcion(in.descripcion());
        p.setCategoria(in.categoria());
        p.setActivos(in.activos());
        p.setPrecio(in.precio());
        p.setCosto(in.costo());
        p.setImagen(in.imagen());
        p.setSpecs(in.specs());
        p.setCompatibles(in.compatibles());
        p.setDropiId(in.dropiId());
        p.setPublicado(in.publicado() == null || in.publicado());
        p.setRequiere(in.requiere() == null ? "" : in.requiere());
        productos.save(p);
        return ProductoAdmin.de(p);
    }

    // ── Medios (pipeline media-forge → revisión humana) ──

    @GetMapping("/medios")
    public List<MediaAsset> medios(@RequestParam(defaultValue = "PENDIENTE") String estado) {
        return media.findByEstadoOrderByIdDesc(estado);
    }

    public record MedioIn(@NotNull Long productoId, @NotBlank @Pattern(regexp = "foto|depth|glb|splat|poster") String tipo,
                          @NotBlank @Pattern(regexp = "^https://.+") @Size(max = 500) String url, Long bytes,
                          @Size(max = 40) String origen, @Size(max = 80) String licencia) {}

    @PostMapping("/medios")
    @ResponseStatus(HttpStatus.CREATED)
    public MediaAsset registrarMedio(@Valid @RequestBody MedioIn in) {
        MediaAsset m = new MediaAsset();
        m.setProductoId(in.productoId());
        m.setTipo(in.tipo());
        m.setUrl(in.url());
        m.setBytes(in.bytes());
        m.setOrigen(in.origen());
        m.setLicencia(in.licencia());
        return media.save(m);
    }

    public record RevisionIn(@NotBlank @Pattern(regexp = "APROBADO|RECHAZADO") String estado) {}

    @PutMapping("/medios/{id}")
    public MediaAsset revisarMedio(@PathVariable Long id, @Valid @RequestBody RevisionIn in) {
        MediaAsset m = media.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        m.setEstado(in.estado());
        return media.save(m);
    }
}
