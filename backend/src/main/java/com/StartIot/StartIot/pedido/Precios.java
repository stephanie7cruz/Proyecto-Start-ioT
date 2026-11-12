package com.StartIot.StartIot.pedido;

import com.StartIot.StartIot.model.Tienda.Producto;
import com.StartIot.StartIot.repository.Repos.ProductoRepo;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Precio de cada línea del carrito, calculado en el servidor.
 * Equipos: tabla producto. Planes de rastreo: plan-{plan}-{activo}-{meses}, precio por equipo GPS (cantidad = nº de GPS).
 * Debe coincidir con PLANES/SUSCRIPCIONES de frontend/src/app/features/personaliza/configurador.data.ts.
 */
@Component
public class Precios {

    static final Map<String, Long> PLAN_MENSUAL = Map.of("start", 20_000L, "starter", 25_000L, "enterprise", 30_000L);
    static final Map<String, String> PLAN_NOMBRE = Map.of("start", "Start", "starter", "Starter", "enterprise", "Enterprise");
    static final Set<Integer> MESES = Set.of(0, 3, 6, 12);
    static final Set<String> ACTIVOS = Set.of("carro", "moto", "camion", "carga", "flotas", "personas", "mascotas");
    private static final Pattern PLAN = Pattern.compile("^plan-(start|starter|enterprise)-([a-z]+)-(\\d{1,2})$");

    public record Linea(Producto producto, String slug, String nombre, BigDecimal precio) {}

    private final ProductoRepo productos;

    public Precios(ProductoRepo productos) {
        this.productos = productos;
    }

    public Linea precio(String slug) {
        String s = slug.trim().toLowerCase();
        Matcher m = PLAN.matcher(s);
        if (m.matches()) {
            int meses = Integer.parseInt(m.group(3));
            if (!ACTIVOS.contains(m.group(2)) || !MESES.contains(meses)) throw noExiste(slug);
            String etiqueta = meses == 0 ? "Prueba" : meses == 12 ? "1 año" : meses + " meses";
            return new Linea(null, s, "Plan " + PLAN_NOMBRE.get(m.group(1)) + " · " + etiqueta,
                    BigDecimal.valueOf(PLAN_MENSUAL.get(m.group(1)) * meses));
        }
        Producto p = productos.findBySlugIgnoreCase(s).filter(Producto::isPublicado).orElseThrow(() -> noExiste(slug));
        return new Linea(p, p.getSlug(), p.getNombre(), p.getPrecio());
    }

    private static ResponseStatusException noExiste(String slug) {
        return new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "Producto no disponible: " + slug);
    }
}
