package com.StartIot.StartIot.pedido;

import com.StartIot.StartIot.model.Tienda.*;
import com.StartIot.StartIot.pago.Wompi;
import com.StartIot.StartIot.repository.Repos.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Ciclo del pedido: PENDIENTE → (Wompi) PAGADO → (Dropi) DESPACHADO → ENTREGADO. Cada cambio deja un registro en crm_outbox. */
@Service
public class PedidoService {

    private static final Logger log = LoggerFactory.getLogger(PedidoService.class);
    private static final String ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final Precios precios;
    private final ClienteRepo clientes;
    private final DireccionRepo direcciones;
    private final PedidoRepo pedidos;
    private final PagoRepo pagos;
    private final EnvioRepo envios;
    private final OutboxRepo outbox;
    private final Wompi wompi;
    private final ObjectMapper mapper;
    private final BigDecimal costoEnvio;

    public PedidoService(Precios precios, ClienteRepo clientes, DireccionRepo direcciones, PedidoRepo pedidos,
                         PagoRepo pagos, EnvioRepo envios, OutboxRepo outbox, Wompi wompi, ObjectMapper mapper,
                         @Value("${tienda.costo-envio:0}") BigDecimal costoEnvio) {
        this.precios = precios;
        this.clientes = clientes;
        this.direcciones = direcciones;
        this.pedidos = pedidos;
        this.pagos = pagos;
        this.envios = envios;
        this.outbox = outbox;
        this.wompi = wompi;
        this.mapper = mapper;
        this.costoEnvio = costoEnvio;
    }

    public static String codigo(String prefijo, int largo) {
        StringBuilder sb = new StringBuilder(prefijo);
        for (int i = 0; i < largo; i++) sb.append(ALFABETO.charAt(RANDOM.nextInt(ALFABETO.length())));
        return sb.toString();
    }

    @Transactional
    public Dto.CheckoutOut crear(Dto.CheckoutIn in) {
        return crear(in, null);
    }

    @Transactional
    public Dto.CheckoutOut crear(Dto.CheckoutIn in, String cuentaCorreo) {
        // Feed caído (503), producto ausente (400) o sin existencias (422): se valida antes de guardar nada.
        Map<String, Precios.Linea> vigentes = precios.actualizar();
        List<Precios.Linea> lineas = in.items().stream().map(i -> Precios.de(vigentes, i.slug())).toList();
        validarExistencias(in.items(), lineas);
        Cliente c = new Cliente();
        c.setNombre(in.cliente().nombre().trim());
        c.setEmail(in.cliente().email().trim().toLowerCase());
        c.setTelefono(in.cliente().telefono().trim());
        c.setDocumento(in.cliente().documento());
        clientes.save(c);

        Direccion d = new Direccion();
        d.setCliente(c);
        d.setDepartamento(in.direccion().departamento());
        d.setCiudad(in.direccion().ciudad());
        d.setLinea1(in.direccion().linea1());
        d.setLinea2(in.direccion().linea2());
        d.setNotas(in.direccion().notas());
        direcciones.save(d);

        Pedido p = new Pedido();
        p.setCodigo(codigo("SIO-", 8));
        p.setCliente(c);
        p.setDireccion(d);
        p.setOrigen(in.origen());
        p.setCuentaCorreo(cuentaCorreo == null ? null : cuentaCorreo.trim().toLowerCase());
        BigDecimal subtotal = BigDecimal.ZERO;
        for (int n = 0; n < in.items().size(); n++) {
            Dto.ItemIn i = in.items().get(n);
            Precios.Linea linea = lineas.get(n);
            PedidoItem item = new PedidoItem();
            item.setPedido(p);
            item.setSlug(linea.slug());
            item.setReserva(linea.stock() != null);
            item.setNombre(linea.nombre());
            item.setPrecioUnitario(linea.precio());
            // costoUnitario queda null: el feed público no trae costo y no debe traerlo. Ver IOT_CAT_06_REPORT.md.
            item.setCantidad(i.cantidad());
            item.setDetalle(i.detalle());
            p.getItems().add(item);
            subtotal = subtotal.add(linea.precio().multiply(BigDecimal.valueOf(i.cantidad())));
        }
        if (subtotal.signum() <= 0) throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "El pedido no tiene valor a pagar.");
        validarKits(p, vigentes);
        p.setSubtotal(subtotal);
        p.setEnvio(costoEnvio);
        p.setTotal(subtotal.add(costoEnvio));
        pedidos.save(p);

        Pago pago = new Pago();
        pago.setPedido(p);
        pago.setReferencia(p.getCodigo() + "-" + codigo("", 4));
        pago.setMontoCentavos(p.getTotal().movePointRight(2).longValueExact());
        pagos.save(pago);

        encolar("registrarPedido", p);
        return new Dto.CheckoutOut(p.getCodigo(), p.getTotal(),
                wompi.urlCheckout(pago.getReferencia(), pago.getMontoCentavos(), p.getCodigo(), c.getEmail()));
    }

    /**
     * Volver a pagar un pedido PENDIENTE o RECHAZADO sin rehacerlo: nueva referencia de pago y URL de Wompi.
     * checkoutUrl es null si Wompi no está configurado (el front lo explica y ofrece contacto).
     */
    @Transactional
    public Dto.CheckoutOut reintentarPago(String codigo) {
        Pedido p = pedidos.findByCodigo(codigo.toUpperCase())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no encontrado"));
        if (p.getEstado() != EstadoPedido.PENDIENTE && p.getEstado() != EstadoPedido.RECHAZADO) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Este pedido ya no tiene pagos pendientes.");
        }
        if (p.getEstado() == EstadoPedido.RECHAZADO) {
            p.setEstado(EstadoPedido.PENDIENTE);
            pedidos.save(p);
        }
        Pago pago = new Pago();
        pago.setPedido(p);
        pago.setReferencia(p.getCodigo() + "-" + codigo("", 4));
        pago.setMontoCentavos(p.getTotal().movePointRight(2).longValueExact());
        pagos.save(pago);
        return new Dto.CheckoutOut(p.getCodigo(), p.getTotal(),
                wompi.urlCheckout(pago.getReferencia(), pago.getMontoCentavos(), p.getCodigo(), p.getCliente().getEmail()));
    }

    @Transactional(readOnly = true)
    public Dto.SeguimientoOut seguimiento(String codigo) {
        return seguimiento(pedidos.findByCodigo(codigo.toUpperCase())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no encontrado")));
    }

    /** Dirección y documento del último pedido de la cuenta, para no escribirlos otra vez (vacío si no hay). */
    @Transactional(readOnly = true)
    public java.util.Map<String, String> ultimaDireccion(String correo) {
        return pedidos.findTop50ByCuentaCorreoOrderByCreadoEnDesc(correo.trim().toLowerCase()).stream().findFirst().map(p -> {
            java.util.Map<String, String> m = new java.util.LinkedHashMap<>();
            m.put("departamento", nz(p.getDireccion().getDepartamento()));
            m.put("ciudad", nz(p.getDireccion().getCiudad()));
            m.put("linea1", nz(p.getDireccion().getLinea1()));
            m.put("linea2", nz(p.getDireccion().getLinea2()));
            m.put("documento", nz(p.getCliente().getDocumento()));
            return m;
        }).orElse(java.util.Map.of());
    }

    private static String nz(String s) { return s == null ? "" : s; }

    /** Solo la cuenta que hizo el pedido (o un admin) puede verlo o pagarlo. Si no, 404 para no revelar que existe. */
    @Transactional(readOnly = true)
    public void verificarDueno(String codigo, String correo, boolean admin) {
        Pedido p = pedidos.findByCodigo(codigo.toUpperCase())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no encontrado"));
        if (!admin && (p.getCuentaCorreo() == null || !p.getCuentaCorreo().equalsIgnoreCase(correo))) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no encontrado");
        }
    }

    @Transactional(readOnly = true)
    public List<Dto.SeguimientoOut> delCliente(String correo) {
        return pedidos.findTop50ByCuentaCorreoOrderByCreadoEnDesc(correo.trim().toLowerCase()).stream().map(this::seguimiento).toList();
    }

    private Dto.SeguimientoOut seguimiento(Pedido p) {
        Envio e = envios.findByPedido(p).orElse(null);
        String pago = pagos.findFirstByPedidoOrderByIdDesc(p).map(Pago::getEstado).orElse(null);
        return new Dto.SeguimientoOut(p.getCodigo(), p.getEstado().name(), p.getCliente().getNombre().split(" ")[0],
                p.getDireccion().getCiudad(), p.getTotal(),
                p.getItems().stream().map(i -> new Dto.ItemOut(i.getSlug(), i.getNombre(), i.getPrecioUnitario(), i.getCantidad(), i.getDetalle())).toList(),
                pago, e == null ? null : e.getEstado(), e == null ? null : e.getTransportadora(), e == null ? null : e.getGuia(),
                p.getCreadoEn(), p.getActualizadoEn());
    }

    /**
     * Evento transaction.updated de Wompi (ya verificado). Idempotente: un pago que ya no está PENDIENTE no cambia.
     * @return false si el evento no corresponde a un pago nuestro o el monto no coincide.
     */
    @Transactional
    public boolean aplicarEventoWompi(JsonNode evento) {
        JsonNode tx = evento.path("data").path("transaction");
        Pago pago = pagos.findByReferencia(tx.path("reference").asText()).orElse(null);
        if (pago == null) return false;
        if (!"PENDIENTE".equals(pago.getEstado())) return true;
        if (tx.path("amount_in_cents").asLong() != pago.getMontoCentavos()) {
            log.warn("Monto Wompi distinto para {}: {} vs {}", pago.getReferencia(), tx.path("amount_in_cents").asLong(), pago.getMontoCentavos());
            return false;
        }
        String estado = tx.path("status").asText();
        if ("PENDING".equals(estado)) return true;
        pago.setTransaccionId(tx.path("id").asText());
        pago.setMetodo(tx.path("payment_method_type").asText(null));
        Pedido p = pago.getPedido();
        if (p.getEstado() == EstadoPedido.CANCELADO) {
            log.error("Evento Wompi {} en pedido cancelado {}. Requiere conciliación.", estado, p.getCodigo());
            return false;
        }
        if ("APPROVED".equals(estado)) {
            pago.setEstado("APROBADO");
            p.setEstado(EstadoPedido.PAGADO);
            Envio e = new Envio();
            e.setPedido(p);
            envios.save(e);
        } else {
            pago.setEstado("RECHAZADO");
            p.setEstado(EstadoPedido.RECHAZADO);
        }
        encolar("actualizarPedido", p);
        return true;
    }

    /** Actualización manual del envío desde /admin (o tras crear la orden en Dropi). */
    @Transactional
    public void actualizarEnvio(String codigo, String estado, String transportadora, String guia, String ordenExterna) {
        Pedido p = pedidos.findByCodigo(codigo)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no encontrado"));
        Envio e = envios.findByPedido(p).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.CONFLICT, "El pedido aún no está pagado"));
        if (estado != null) e.setEstado(estado);
        if (transportadora != null) e.setTransportadora(transportadora);
        if (guia != null) e.setGuia(guia);
        if (ordenExterna != null) e.setOrdenExterna(ordenExterna);
        if ("DESPACHADO".equals(e.getEstado())) p.setEstado(EstadoPedido.DESPACHADO);
        if ("ENTREGADO".equals(e.getEstado())) {
            p.setEstado(EstadoPedido.ENTREGADO);
            e.setEntregadoEn(java.time.Instant.now());
        }
        p.setActualizadoEn(java.time.Instant.now());
        encolar("actualizarPedido", p);
    }

    void encolar(String accion, Pedido p) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("codigo", p.getCodigo());
        payload.put("estado", p.getEstado().name());
        payload.put("total", p.getTotal());
        payload.put("nombre", p.getCliente().getNombre());
        payload.put("email", p.getCliente().getEmail());
        payload.put("telefono", p.getCliente().getTelefono());
        payload.put("ciudad", p.getDireccion().getCiudad());
        payload.put("origen", p.getOrigen());
        payload.put("items", p.getItems().stream().map(i -> Map.of("slug", i.getSlug(), "nombre", i.getNombre(),
                "cantidad", i.getCantidad(), "precioUnitario", i.getPrecioUnitario())).toList());
        envios.findByPedido(p).ifPresent(e -> {
            payload.put("envio", e.getEstado());
            payload.put("guia", e.getGuia());
            payload.put("transportadora", e.getTransportadora());
        });
        CrmOutbox o = new CrmOutbox();
        o.setAccion(accion);
        o.setCodigo(p.getCodigo());
        try {
            o.setPayload(mapper.writeValueAsString(payload));
        } catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
        outbox.save(o);
    }

    /**
     * Cada equipo llega con lo que necesita para funcionar: un accesorio de vehículo necesita un GPS y cada producto
     * con «requiere» en el feed necesita esos productos en el mismo pedido. Categorías y requisitos salen del feed
     * (IOT-CAT-06), no de la tabla producto.
     */
    static void validarKits(Pedido p, Map<String, Precios.Linea> vigentes) {
        int gps = 0;
        boolean accesorios = false;
        java.util.Set<String> slugs = new java.util.HashSet<>();
        for (PedidoItem i : p.getItems()) slugs.add(i.getSlug());
        java.util.Set<String> faltan = new java.util.TreeSet<>();
        for (PedidoItem i : p.getItems()) {
            Precios.Linea l = vigentes.get(i.getSlug());
            if ("GPS".equals(l.categoria())) gps += i.getCantidad();
            else if ("ACCESORIO".equals(l.categoria())) accesorios = true;
            for (String r : l.requiere()) {
                if (!slugs.contains(r)) faltan.add(l.nombre() + " necesita " + r.toUpperCase());
            }
        }
        if (gps == 0 && accesorios) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "Los accesorios necesitan un GPS. Agrega un GPS o quítalos del carrito.");
        }
        if (!faltan.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "Falta lo que necesita para funcionar: " + String.join("; ", faltan) + ".");
        }
    }

    /**
     * Si el feed informa existencias, no se vende más de lo que hay (la misma referencia en varias líneas suma) y el
     * mensaje dice cuántas quedan. Sin existencias informadas (bajo pedido) se acepta (decisión de Cristian, 2026-12-21).
     */
    void validarExistencias(List<Dto.ItemIn> items, List<Precios.Linea> lineas) {
        Map<Precios.Linea, Integer> pedidas = new LinkedHashMap<>();
        for (int n = 0; n < items.size(); n++) pedidas.merge(lineas.get(n), items.get(n).cantidad(), Integer::sum);
        if (pedidas.keySet().stream().noneMatch(l -> l.stock() != null)) return;
        pedidos.bloquearInventario();
        pedidas.forEach((l, cantidad) -> {
            if (l.stock() == null) return;
            long libres = Math.max(0, l.stock() - pedidos.reservadas(l.slug()));
            if (cantidad > libres) {
                throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, (libres == 1
                        ? "Solo queda 1 unidad de " : "Solo quedan " + libres + " unidades de ") + l.nombre() + ".");
            }
        });
    }

    public List<Pedido> recientes() {
        return pedidos.findTop200ByOrderByCreadoEnDesc();
    }
}
