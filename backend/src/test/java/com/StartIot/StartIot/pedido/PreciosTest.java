package com.StartIot.StartIot.pedido;

import com.StartIot.StartIot.crm.CrmClient;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** IOT-CAT-06: el precio del pedido sale del feed del CRM y nunca de un precio viejo. */
class PreciosTest {

    static final String FEED = """
            {"success":true,"data":[
             {"id":"PRD-SIOT-STRT3","nombre":"GPS 4G","categoria":"GPS","precio":153051.14},
             {"id":"PRD-SIOT-STRT8","nombre":"Relé de corte","categoria":"ACCESORIO","precio":7997},
             {"id":"PRD-SIOT-STRT9","nombre":"Sin precio","categoria":"GPS","precio":0},
             {"id":"PRD-SIOT-STRT30","nombre":"TAG RFID","categoria":"ACCESORIOS","precio":5000},
             {"id":"PRD-SIOT-STRT201","nombre":"Teleportero","categoria":"CÁMARAS","precio":300000,"requiere":"PRD-SIOT-STRT202"}]}""";

    /** CrmClient que responde lo que diga la prueba; null = CRM caído. */
    static class CrmFalso extends CrmClient {
        String respuesta = FEED;
        int llamadas;

        CrmFalso() {
            super(new ObjectMapper(), "http://crm.invalid", "k");
        }

        @Override
        public String get(String action) throws IOException {
            llamadas++;
            assertThat(action).isEqualTo("productos");
            if (respuesta == null) throw new IOException("CRM caído");
            return respuesta;
        }
    }

    @Test
    void elPrecioDelPedidoEsElDelFeed() {
        Precios precios = new Precios(new CrmFalso(), new ObjectMapper(), 300_000);
        var v = precios.vigentes();
        Precios.Linea gps = Precios.de(v, " prd-siot-STRT3 ");
        assertThat(gps.precio()).isEqualByComparingTo(new BigDecimal("153051")); // peso entero, como la tienda
        assertThat(gps.slug()).isEqualTo("prd-siot-strt3");
        assertThat(gps.categoria()).isEqualTo("GPS");
        assertThat(Precios.de(v, "PRD-SIOT-STRT8").categoria()).isEqualTo("ACCESORIO");
        assertThat(Precios.de(v, "PRD-SIOT-STRT30").categoria()).isEqualTo("ACCESO"); // un tag es de control de acceso
        assertThat(Precios.de(v, "PRD-SIOT-STRT201").categoria()).isEqualTo("CAMARA");
        assertThat(Precios.de(v, "PRD-SIOT-STRT201").requiere()).containsExactly("prd-siot-strt202");
    }

    @Test
    void unProductoAusenteOSinPrecioSeRechazaCon400() {
        var v = new Precios(new CrmFalso(), new ObjectMapper(), 300_000).vigentes();
        for (String slug : new String[]{"NOEXISTE", "strt3", "PRD-SIOT-STRT9"}) {
            assertThatThrownBy(() -> Precios.de(v, slug)).isInstanceOfSatisfying(ResponseStatusException.class,
                    e -> assertThat(e.getStatusCode().value()).isEqualTo(400));
        }
    }

    @Test
    void conElFeedCaidoNoHayPrecios() {
        CrmFalso crm = new CrmFalso();
        crm.respuesta = null;
        assertThatThrownBy(() -> new Precios(crm, new ObjectMapper(), 300_000).vigentes())
                .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode().value()).isEqualTo(503));
        crm.respuesta = "{\"success\":false,\"error\":\"x\"}";
        assertThatThrownBy(() -> new Precios(crm, new ObjectMapper(), 300_000).vigentes())
                .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode().value()).isEqualTo(503));
    }

    @Test
    void elCacheVencidoNoSeUsaSiElFeedSeCae() {
        CrmFalso crm = new CrmFalso();
        Precios vigente = new Precios(crm, new ObjectMapper(), 300_000);
        vigente.vigentes();
        crm.respuesta = null;
        assertThat(vigente.vigentes()).containsKey("prd-siot-strt3"); // dentro del TTL no vuelve a llamar
        assertThat(crm.llamadas).isEqualTo(1);

        CrmFalso crm2 = new CrmFalso();
        Precios vencido = new Precios(crm2, new ObjectMapper(), 0);
        vencido.vigentes();
        crm2.respuesta = null;
        assertThatThrownBy(vencido::vigentes).isInstanceOfSatisfying(ResponseStatusException.class,
                e -> assertThat(e.getStatusCode().value()).isEqualTo(503));
        crm2.respuesta = FEED.replace("153051.14", "160000");
        assertThat(Precios.de(vencido.vigentes(), "prd-siot-strt3").precio()).isEqualByComparingTo("160000");
    }

    /** Riesgo de catálogo: un id repetido haría que la ficha (primera fila) y el cobro (última) difieran. */
    @Test
    void unIdRepetidoEnElFeedNoSeVende() {
        CrmFalso crm = new CrmFalso();
        crm.respuesta = """
                {"success":true,"data":[
                 {"id":"PRD-SIOT-11","nombre":"Barato","categoria":"GPS","precio":6068},
                 {"id":"prd-siot-11","nombre":"Caro","categoria":"GPS","precio":24371},
                 {"id":"PRD-SIOT-STRT8","nombre":"Relé","categoria":"GPS","precio":7997}]}""";
        var v = new Precios(crm, new ObjectMapper(), 300_000).vigentes();
        assertThatThrownBy(() -> Precios.de(v, "PRD-SIOT-11")).isInstanceOfSatisfying(ResponseStatusException.class,
                e -> assertThat(e.getStatusCode().value()).isEqualTo(400));
        assertThat(Precios.de(v, "PRD-SIOT-STRT8").precio()).isEqualByComparingTo("7997");
    }

    /** Un precio menor a 0,5 se redondea a 0: no debe quedar vendible (ni en un carrito mixto). */
    @Test
    void unPrecioQueRedondeaACeroNoSeVende() {
        CrmFalso crm = new CrmFalso();
        crm.respuesta = FEED.replace("\"precio\":7997", "\"precio\":0.3");
        var v = new Precios(crm, new ObjectMapper(), 300_000).vigentes();
        assertThatThrownBy(() -> Precios.de(v, "PRD-SIOT-STRT8")).isInstanceOfSatisfying(ResponseStatusException.class,
                e -> assertThat(e.getStatusCode().value()).isEqualTo(400));
    }
}
