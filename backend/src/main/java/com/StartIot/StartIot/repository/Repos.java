package com.StartIot.StartIot.repository;

import com.StartIot.StartIot.model.Tienda.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

/** Repositorios de la tienda. */
public final class Repos {
    private Repos() {}

    public interface ProductoRepo extends JpaRepository<Producto, Long> {
        Optional<Producto> findBySlugIgnoreCase(String slug);
        List<Producto> findByPublicadoTrueOrderByCategoriaDescNombreAsc();
        Optional<Producto> findFirstByDropiId(String dropiId);
        List<Producto> findByDropiIdIsNotNull();
    }

    public interface ClienteRepo extends JpaRepository<Cliente, Long> {}

    public interface DireccionRepo extends JpaRepository<Direccion, Long> {}

    public interface PedidoRepo extends JpaRepository<Pedido, Long> {
        // Separar el bloqueo de la suma para leer el commit anterior bajo READ COMMITTED.
        @Query(value = "select id from cierre_inventario where id = 1 for update", nativeQuery = true)
        int bloquearInventario();

        @Query(value = """
                select coalesce(sum(i.cantidad), 0) from pedido_item i
                join pedido p on p.id = i.pedido_id
                where i.slug = ?1 and i.reserva and p.estado <> 'CANCELADO'
                """, nativeQuery = true)
        long reservadas(String slug);

        Optional<Pedido> findByCodigo(String codigo);
        List<Pedido> findTop200ByOrderByCreadoEnDesc();
        /** Pedidos hechos con la sesión de esa cuenta (no por el correo del cliente: no hay verificación de correo). */
        List<Pedido> findTop50ByCuentaCorreoOrderByCreadoEnDesc(String cuentaCorreo);
        long countByEstado(EstadoPedido estado);

        @Query("select coalesce(sum(p.total), 0) from Pedido p where p.estado in ('PAGADO','DESPACHADO','ENTREGADO')")
        BigDecimal ventas();

        /** Costo de lo vendido con los costos de proveedor guardados en cada línea (IOT-CAT-06). */
        @Query("select coalesce(sum(i.costoUnitario * i.cantidad), 0) from PedidoItem i "
                + "where i.pedido.estado in ('PAGADO','DESPACHADO','ENTREGADO') and i.costoUnitario is not null")
        BigDecimal costoVendido();

        /** Líneas vendidas sin costo conocido: mientras haya alguna, la utilidad del admin está sobreestimada. */
        @Query("select count(i) from PedidoItem i "
                + "where i.pedido.estado in ('PAGADO','DESPACHADO','ENTREGADO') and i.costoUnitario is null")
        long lineasVendidasSinCosto();
    }

    public interface PagoRepo extends JpaRepository<Pago, Long> {
        Optional<Pago> findByReferencia(String referencia);
        Optional<Pago> findFirstByPedidoOrderByIdDesc(Pedido pedido);
        List<Pago> findTop200ByOrderByCreadoEnDesc();
    }

    public interface EnvioRepo extends JpaRepository<Envio, Long> {
        Optional<Envio> findByPedido(Pedido pedido);
        List<Envio> findByEstado(String estado);
        List<Envio> findTop200ByOrderByActualizadoEnDesc();
    }

    public interface GastoRepo extends JpaRepository<Gasto, Long> {
        List<Gasto> findAllByOrderByFechaDesc();

        @Query("select coalesce(sum(g.monto), 0) from Gasto g")
        BigDecimal total();
    }

    public interface OutboxRepo extends JpaRepository<CrmOutbox, Long> {
        List<CrmOutbox> findTop50ByEnviadoEnIsNullAndIntentosLessThanOrderByIdAsc(int intentos);
    }

    public interface MediaRepo extends JpaRepository<MediaAsset, Long> {
        List<MediaAsset> findByProductoIdAndEstado(Long productoId, String estado);
        List<MediaAsset> findByEstadoOrderByIdDesc(String estado);
    }

    public interface KitRepo extends JpaRepository<KitConfigurado, Long> {}

    public interface RegistroRepo extends JpaRepository<RegistroLinea, Long> {
        Optional<RegistroLinea> findByEmailAndLineaAndTipo(String email, String linea, String tipo);
    }
}
