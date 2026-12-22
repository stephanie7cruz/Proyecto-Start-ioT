package com.StartIot.StartIot.envio;

import com.StartIot.StartIot.model.Tienda.Producto;
import com.StartIot.StartIot.repository.Repos.ProductoRepo;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** La sincronización horaria no vuelve a publicar un producto de Dropi que se vendería al costo o por debajo. */
class DropiSyncTest {

    static boolean publicadoTras(String json) throws Exception {
        Producto existente = new Producto();
        existente.setId(1L);
        existente.setDropiId("77");
        existente.setPublicado(false);
        existente.setPrecio(new BigDecimal("50000"));
        ProductoRepo repo = mock(ProductoRepo.class);
        when(repo.findFirstByDropiId(anyString())).thenReturn(Optional.of(existente));
        when(repo.save(any())).thenAnswer(i -> i.getArgument(0));
        DropiSync sync = new DropiSync(new ObjectMapper(), repo, "http://dropi.invalid", "", "k");
        return sync.aplicar(new ObjectMapper().readTree(json)).isPublicado();
    }

    @Test
    void conMargenYStockSePublica() throws Exception {
        assertThat(publicadoTras("{\"id\":77,\"sale_price\":\"10000\",\"suggested_price\":\"19000\",\"stock\":5}")).isTrue();
    }

    @Test
    void precioIgualOMenorAlCostoNoSePublica() throws Exception {
        assertThat(publicadoTras("{\"id\":77,\"sale_price\":\"19000\",\"suggested_price\":\"19000\",\"stock\":5}")).isFalse();
        assertThat(publicadoTras("{\"id\":77,\"sale_price\":\"20000\",\"suggested_price\":\"19000\",\"stock\":5}")).isFalse();
    }

    @Test
    void sinCostoInformadoSeConservaElComportamientoAnterior() throws Exception {
        // Dropi sin sale_price: el costo queda en 0 (como antes) y el producto se publica por stock y active.
        assertThat(publicadoTras("{\"id\":77,\"suggested_price\":\"19000\",\"stock\":5}")).isTrue();
    }
}
