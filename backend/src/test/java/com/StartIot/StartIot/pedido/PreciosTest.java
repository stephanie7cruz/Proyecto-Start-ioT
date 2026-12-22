package com.StartIot.StartIot.pedido;

import com.StartIot.StartIot.model.Tienda.Producto;
import com.StartIot.StartIot.repository.Repos.ProductoRepo;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** Una línea con precio en 0 (o que redondea a 0) no se vende, ni en un carrito con otro producto normal. */
class PreciosTest {

    static Precios con(String precio) {
        Producto p = new Producto();
        p.setSlug("gps");
        p.setNombre("GPS");
        p.setPublicado(true);
        p.setPrecio(precio == null ? null : new BigDecimal(precio));
        ProductoRepo repo = mock(ProductoRepo.class);
        when(repo.findBySlugIgnoreCase(anyString())).thenReturn(Optional.of(p));
        return new Precios(repo);
    }

    @Test
    void conPrecioSeVende() {
        assertThat(con("1000").precio("gps").precio()).isEqualByComparingTo("1000");
    }

    @Test
    void sinPrecioEnCeroOMenorAMedioPesoNoSeVende() {
        for (String precio : new String[]{null, "0", "0.3", "-5"}) {
            assertThatThrownBy(() -> con(precio).precio("gps")).as("precio %s", precio)
                    .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode().value()).isEqualTo(422));
        }
    }
}
