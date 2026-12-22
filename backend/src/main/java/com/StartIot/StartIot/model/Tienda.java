package com.StartIot.StartIot.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * Entidades de la tienda en un solo archivo: son datos planos que se leen juntos.
 * Las tablas las crea Flyway (db/migration); Hibernate solo valida.
 */
public final class Tienda {
    private Tienda() {}

    public enum EstadoPedido { PENDIENTE, PAGADO, DESPACHADO, ENTREGADO, RECHAZADO, CANCELADO }

    @Entity(name = "Producto")
    @Table(name = "producto")
    @Getter
    @Setter
    public static class Producto {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        private Long id;
        private String slug;
        private String nombre;
        private String descripcion;
        private String categoria;
        /** CSV: carro,moto,... */
        private String activos;
        private BigDecimal precio;
        /** Costo del proveedor; solo para rentabilidad en el admin. */
        @JsonIgnore
        private BigDecimal costo;
        private String imagen;
        private String specs;
        private String compatibles;
        @JsonIgnore
        private String dropiId;
        private boolean publicado = true;
        /** CSV de slugs que el producto necesita para funcionar (ramal, fuente, memoria…). */
        private String requiere = "";
        /** dropi | mock: los mock son de referencia hasta que se reemplazan por un producto de Dropi. */
        private String origen = "dropi";

        /** Cómo se conecta, para el cliente (Start IoT no hace instalaciones). Sale de specs y activos. */
        @Transient
        public String getInstalacion() {
            String s = specs == null ? "" : specs.toLowerCase();
            String a = activos == null ? "" : activos.toLowerCase();
            if (s.contains("plug and play")) return "Lo conectas tú en segundos al encendedor.";
            if (s.contains("obd")) return "Lo conectas tú al puerto OBD, sin cables.";
            if (s.contains("collar") || a.equals("mascotas")) return "Se ajusta al collar de tu mascota.";
            if (a.equals("personas")) return "Lo llevas en el bolsillo, el bolso o la maleta.";
            if ("GPS".equals(categoria) && (a.contains("carro") || a.contains("moto") || a.contains("camion"))) {
                return "Va conectado a la energía del vehículo. Te llega con su manual paso a paso.";
            }
            return "Te llega listo para conectar, con su manual paso a paso.";
        }

        /** Voltaje de operación si viene en las especificaciones (p. ej. "9-90 V"); null si no. */
        @Transient
        public String getVoltaje() {
            if (specs == null) return null;
            for (String v : specs.split(",")) {
                if (v.trim().matches("(?i).*\\d\\s*(-|a)\\s*\\d+\\s*v")) return v.trim();
            }
            return null;
        }
    }

    @Entity(name = "Cliente")
    @Table(name = "cliente")
    @Getter
    @Setter
    public static class Cliente {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        private Long id;
        private String nombre;
        private String email;
        private String telefono;
        private String documento;
    }

    @Entity(name = "Direccion")
    @Table(name = "direccion")
    @Getter
    @Setter
    public static class Direccion {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        private Long id;
        @ManyToOne(optional = false)
        @JoinColumn(name = "cliente_id")
        private Cliente cliente;
        private String departamento;
        private String ciudad;
        private String linea1;
        private String linea2;
        private String notas;
    }

    @Entity(name = "Pedido")
    @Table(name = "pedido")
    @Getter
    @Setter
    public static class Pedido {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        private Long id;
        private String codigo;
        @ManyToOne(optional = false)
        @JoinColumn(name = "cliente_id")
        private Cliente cliente;
        @ManyToOne(optional = false)
        @JoinColumn(name = "direccion_id")
        private Direccion direccion;
        @Enumerated(EnumType.STRING)
        private EstadoPedido estado = EstadoPedido.PENDIENTE;
        private BigDecimal subtotal;
        private BigDecimal envio = BigDecimal.ZERO;
        private BigDecimal total;
        private String origen;
        /** Correo de la cuenta que hizo el pedido con sesión iniciada (null = invitado). Solo esos aparecen en Mis pedidos. */
        private String cuentaCorreo;
        @OneToMany(mappedBy = "pedido", cascade = CascadeType.ALL, orphanRemoval = true)
        @OrderBy("id")
        private List<PedidoItem> items = new ArrayList<>();
        private Instant creadoEn = Instant.now();
        private Instant actualizadoEn = Instant.now();

        @PreUpdate
        void tocar() { actualizadoEn = Instant.now(); }
    }

    @Entity(name = "PedidoItem")
    @Table(name = "pedido_item")
    @Getter
    @Setter
    public static class PedidoItem {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        private Long id;
        @ManyToOne(optional = false)
        @JoinColumn(name = "pedido_id")
        @JsonIgnore
        private Pedido pedido;
        @ManyToOne
        @JoinColumn(name = "producto_id")
        @JsonIgnore
        private Producto producto;
        private boolean reserva;
        private String slug;
        private String nombre;
        private BigDecimal precioUnitario;
        /**
         * Costo de proveedor al momento de la venta, solo para el margen del admin (nunca sale en el feed ni al cliente).
         * Antes se leía de producto.costo; desde IOT-CAT-06 la línea ya no apunta a la tabla producto.
         */
        @JsonIgnore
        private BigDecimal costoUnitario;
        private int cantidad;
        private String detalle;
    }

    @Entity(name = "Pago")
    @Table(name = "pago")
    @Getter
    @Setter
    public static class Pago {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        private Long id;
        @ManyToOne(optional = false)
        @JoinColumn(name = "pedido_id")
        private Pedido pedido;
        private String proveedor = "WOMPI";
        private String referencia;
        private long montoCentavos;
        /** PENDIENTE | APROBADO | RECHAZADO */
        private String estado = "PENDIENTE";
        private String transaccionId;
        private String metodo;
        private Instant creadoEn = Instant.now();
        private Instant actualizadoEn = Instant.now();

        @PreUpdate
        void tocar() { actualizadoEn = Instant.now(); }
    }

    @Entity(name = "Envio")
    @Table(name = "envio")
    @Getter
    @Setter
    public static class Envio {
        public static final String POR_DESPACHAR = "POR_DESPACHAR";

        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        private Long id;
        @OneToOne(optional = false)
        @JoinColumn(name = "pedido_id")
        private Pedido pedido;
        private String proveedor = "DROPI";
        private String ordenExterna;
        private String transportadora;
        private String guia;
        /** POR_DESPACHAR | ERROR | DESPACHADO | ENTREGADO | NOVEDAD */
        private String estado = POR_DESPACHAR;
        private Instant entregadoEn;
        private Instant creadoEn = Instant.now();
        private Instant actualizadoEn = Instant.now();

        @PreUpdate
        void tocar() { actualizadoEn = Instant.now(); }
    }

    @Entity(name = "Gasto")
    @Table(name = "gasto")
    @Getter
    @Setter
    public static class Gasto {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        private Long id;
        private LocalDate fecha;
        private String categoria;
        private String descripcion;
        private BigDecimal monto;
        @Column(name = "pedido_id")
        private Long pedidoId;
    }

    @Entity(name = "CrmOutbox")
    @Table(name = "crm_outbox")
    @Getter
    @Setter
    public static class CrmOutbox {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        private Long id;
        private String accion;
        private String codigo;
        private String payload;
        private int intentos;
        private String ultimoError;
        private Instant creadoEn = Instant.now();
        private Instant enviadoEn;
    }

    @Entity(name = "MediaAsset")
    @Table(name = "media_asset")
    @Getter
    @Setter
    public static class MediaAsset {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        private Long id;
        @Column(name = "producto_id")
        private Long productoId;
        /** foto | depth | glb | splat | poster */
        private String tipo;
        private String url;
        private Long bytes;
        /** PENDIENTE | APROBADO | RECHAZADO */
        private String estado = "PENDIENTE";
        private String origen;
        private String licencia;
    }

    @Entity(name = "KitConfigurado")
    @Table(name = "kit_configurado")
    @Getter
    @Setter
    public static class KitConfigurado {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        private Long id;
        private String codigo;
        private String linea;
        private String activo;
        private String items;
        private BigDecimal total;
        private String email;
    }

    /** Registro de AgentWallet (referido) o DriveFlow (lista de espera). Uno por correo, línea y tipo. */
    @Entity(name = "RegistroLinea")
    @Table(name = "registro_linea")
    @Getter
    @Setter
    public static class RegistroLinea {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        private Long id;
        private String codigo;
        private String linea;
        private String tipo;
        private String nombre;
        private String email;
        private String telefono;
        private Instant creadoEn = Instant.now();
    }
}
