package com.StartIot.StartIot.pedido;

import com.StartIot.StartIot.model.Tienda.Producto;
import com.StartIot.StartIot.repository.Repos.ProductoRepo;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;

/**
 * Precio de cada línea del carrito, calculado en el servidor desde la tabla producto.
 * Solo se vende hardware: los planes de rastreo (plan-…) se retiraron el 22 nov 2026 y ya no tienen precio.
 */
@Component
// Pendiente antes de habilitar el pago (app.checkout-habilitado): estos precios salen de la tabla producto, que
// ya no se actualiza. Deben salir del feed del CRM, la única fuente desde IOT-CAT-03.
public class Precios {

    public record Linea(Producto producto, String slug, String nombre, BigDecimal precio) {}

    private final ProductoRepo productos;

    public Precios(ProductoRepo productos) {
        this.productos = productos;
    }

    public Linea precio(String slug) {
        String s = slug.trim().toLowerCase();
        Producto p = productos.findBySlugIgnoreCase(s).filter(Producto::isPublicado).orElseThrow(() -> noExiste(slug));
        return new Linea(p, p.getSlug(), p.getNombre(), p.getPrecio());
    }

    private static ResponseStatusException noExiste(String slug) {
        return new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "Producto no disponible: " + slug);
    }
}
