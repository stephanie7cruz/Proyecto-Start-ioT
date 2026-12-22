package com.StartIot.StartIot.pedido;

import com.StartIot.StartIot.pago.Wompi;
import com.StartIot.StartIot.repository.Repos.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Riesgos de catálogo al crear el pedido: existencias informadas y líneas sin valor en carritos mixtos. */
class PedidoServiceTest {

    static final String FEED = """
            {"success":true,"data":[
             {"id":"NORMAL","nombre":"GPS","categoria":"GPS","precio":1000},
             {"id":"CON_STOCK","nombre":"GPS stock 5","categoria":"GPS","precio":1000,"stock":5},
             {"id":"SIN_STOCK","nombre":"GPS stock 0","categoria":"GPS","precio":1000,"stock":0},
             {"id":"FRACCION","precio":1000,"stock":1.5},
             {"id":"MARCA","precio":1000,"disponibilidad":" agotado "},
             {"id":"CENTAVOS","nombre":"GPS 0,3","categoria":"GPS","precio":0.3}]}""";

    ClienteRepo clientes = mock(ClienteRepo.class);
    PedidoRepo pedidos = mock(PedidoRepo.class);

    PedidoService servicio() {
        PreciosTest.CrmFalso crm = new PreciosTest.CrmFalso();
        crm.respuesta = FEED;
        EnvioRepo envios = mock(EnvioRepo.class);
        when(envios.findByPedido(any())).thenReturn(Optional.empty());
        return new PedidoService(new Precios(crm, new ObjectMapper(), 300_000), clientes,
                mock(DireccionRepo.class), pedidos, mock(PagoRepo.class), envios, mock(OutboxRepo.class),
                new Wompi("", "", "", "https://checkout.invalid/", "http://localhost/"), new ObjectMapper(), BigDecimal.ZERO);
    }

    static Dto.CheckoutIn pedido(Dto.ItemIn... items) {
        return new Dto.CheckoutIn(new Dto.ClienteIn("Ana Prueba", "ana@ejemplo.test", "3001234567", null),
                new Dto.DireccionIn("Antioquia", "Medellín", "Calle 1", null, null), List.of(items), true, "prueba");
    }

    static Dto.ItemIn item(String slug, int cantidad) {
        return new Dto.ItemIn(slug, cantidad, null);
    }

    static void rechaza(Runnable r, int estado) {
        rechaza(r, estado, "");
    }

    static void rechaza(Runnable r, int estado, String mensaje) {
        assertThatThrownBy(r::run).isInstanceOfSatisfying(ResponseStatusException.class, e -> {
            assertThat(e.getStatusCode().value()).isEqualTo(estado);
            assertThat(e.getReason()).contains(mensaje);
        });
    }

    @Test
    void descartaFraccionesYAgotados() {
        rechaza(() -> servicio().crear(pedido(item("FRACCION", 1))), 400);
        rechaza(() -> servicio().crear(pedido(item("MARCA", 1))), 400);
    }

    @Test
    void sinExistenciaInformadaSeVende() {
        assertThat(servicio().crear(pedido(item("NORMAL", 99))).total()).isEqualByComparingTo("99000");
        assertThat(servicio().crear(pedido(item("CON_STOCK", 5))).total()).isEqualByComparingTo("5000");
    }

    @Test
    void masUnidadesQueLasExistenciasInformadasSeRechaza() {
        // Decisión de Cristian (2026-12-21): 422 con cuántas quedan y sin crear nada (ni cliente ni pedido).
        rechaza(() -> servicio().crear(pedido(item("CON_STOCK", 99))), 422, "Solo quedan 5 unidades de GPS stock 5");
        // La misma referencia en dos líneas (p. ej. con otro detalle) suma.
        rechaza(() -> servicio().crear(pedido(item("CON_STOCK", 3), item("con_stock", 3))), 422, "Solo quedan 5");
        verify(clientes, never()).save(any());
        verify(pedidos, never()).save(any());
    }

    @Test
    void conCeroUnidadesInformadasEsAgotadoYNoSeVende() {
        // Oculto como agotado aunque no venga marcado AGOTADO: es como si no estuviera en el feed.
        rechaza(() -> servicio().crear(pedido(item("SIN_STOCK", 1))), 400, "Producto no disponible");
        verify(clientes, never()).save(any());
    }

    @Test
    void unaLineaSinValorSeRechazaAunqueElCarritoTengaOtraNormal() {
        rechaza(() -> servicio().crear(pedido(item("CENTAVOS", 1), item("NORMAL", 1))), 400);
    }
}
