package com.StartIot.StartIot;

import com.StartIot.StartIot.pago.Wompi;
import com.StartIot.StartIot.repository.Repos.EnvioRepo;
import com.StartIot.StartIot.repository.Repos.OutboxRepo;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH",
        "wompi.public-key=pub_test_x", "wompi.integrity-secret=test_integrity_x", "wompi.events-secret=test_events_x",
        "app.admin.email=admin@startiot.co", "app.admin.password=clave-admin-de-prueba", "app.tick-ms=3600000",
        "app.internal-token=token-interno-de-prueba", "app.checkout-habilitado=true"})
@AutoConfigureMockMvc
class StartIotApplicationTests {
    @Autowired com.StartIot.StartIot.pedido.PedidoService servicio;
    @Autowired org.springframework.jdbc.core.JdbcTemplate db;

    @Test
    @org.springframework.test.annotation.DirtiesContext
    void soloUnPedidoPuedeComprarLasUltimasCinco() throws Exception {
        var entrada = mapper.readValue("""
            {"cliente":{"nombre":"Ana Ruiz","email":"ana@example.org","telefono":"3001234567"},
             "direccion":{"departamento":"Antioquia","ciudad":"Medellin","linea1":"Calle 1"},
             "aceptaTerminos":true,"origen":"prueba","items":[{"slug":"ultimo","cantidad":5}]}
            """, com.StartIot.StartIot.pedido.Dto.CheckoutIn.class);
        var salida = new java.util.concurrent.CyclicBarrier(2);
        java.util.concurrent.Callable<Integer> compra = () -> {
            salida.await(10, java.util.concurrent.TimeUnit.SECONDS);
            try {
                servicio.crear(entrada);
                return 200;
            } catch (org.springframework.web.server.ResponseStatusException e) {
                return e.getStatusCode().value();
            }
        };
        try (var pool = java.util.concurrent.Executors.newFixedThreadPool(2)) {
            var a = pool.submit(compra);
            var b = pool.submit(compra);
            assertThat(java.util.List.of(a.get(), b.get())).containsExactlyInAnyOrder(200, 422);
        }
        org.assertj.core.api.Assertions.assertThatThrownBy(() -> servicio.crear(entrada))
                .isInstanceOfSatisfying(org.springframework.web.server.ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode().value()).isEqualTo(422));
        assertThat(db.update("""
                update pedido set estado = 'CANCELADO'
                where id in (select pedido_id from pedido_item where slug = 'ultimo')
                """)).isOne();
        assertThat(servicio.crear(entrada).codigo()).isNotBlank();
    }


    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired EnvioRepo envios;
    @Autowired OutboxRepo outbox;
    @Autowired com.StartIot.StartIot.pedido.TiendaController tienda;
    @Autowired com.StartIot.StartIot.pedido.Precios precios;
    @Autowired com.StartIot.StartIot.repository.Repos.PedidoRepo pedidosRepo;
    /** El feed del CRM (IOT-CAT-06): de aquí salen los precios del pedido. */
    @org.springframework.test.context.bean.override.mockito.MockitoBean com.StartIot.StartIot.crm.CrmClient crm;

    @BeforeEach
    void feedDelCrm() throws Exception {
        org.mockito.Mockito.when(crm.get("productos")).thenReturn("""
                {"success":true,"data":[
                 {"id":"ultimo","nombre":"GPS","precio":1000,"stock":5},
                 {"id":"PRD-SIOT-STRT3","nombre":"GPS 4G","categoria":"GPS","precio":153051.14},
                 {"id":"PRD-SIOT-STRT8","nombre":"Relé de corte","categoria":"ACCESORIO","precio":7997},
                 {"id":"PRD-SIOT-STRT10","nombre":"Ramal","categoria":"CABLE","precio":19200},
                 {"id":"PRD-SIOT-STRT100","nombre":"Cerradura","categoria":"CONTROL DE ACCESO","precio":250000},
                 {"id":"PRD-SIOT-STRT201","nombre":"Teleportero","categoria":"CÁMARAS","precio":300000,"requiere":"PRD-SIOT-STRT202"},
                 {"id":"PRD-SIOT-STRT202","nombre":"Fuente 12 V","categoria":"FUENTE DE ALIMENTACIÓN","precio":30000}]}""");
    }

    @Test
    void firmasWompiCoincidenConLaDocumentacion() throws Exception {
        // Ejemplo de https://docs.wompi.co/docs/colombia/widget-checkout-web/
        assertThat(Wompi.firmaIntegridad("sk8-438k4-xmxm392-sn2m", 2490000, "COP", "prod_integrity_Z5mMke9x0k8gpErbDqwrJXMqsI6SFli6"))
                .isEqualTo("37c8407747e595535433ef8f6a811d853cd943046624a0ec04662b17bbf33bf5");
        // Cadena de https://docs.wompi.co/docs/colombia/eventos/ (el checksum publicado allí es ilustrativo:
        // no es el SHA256 de su propia cadena; este sí lo es).
        JsonNode evento = mapper.readTree("""
                {"event":"transaction.updated","data":{"transaction":{"id":"1234-1610641025-49201","status":"APPROVED","amount_in_cents":4490000}},
                 "signature":{"properties":["transaction.id","transaction.status","transaction.amount_in_cents"],
                 "checksum":"5A18EC5E8FDB7DF463E9F94774CBA8F583BA21BD04A09CEFF2EA68A4BC0AEFBE"},"timestamp":1530291411}""");
        assertThat(Wompi.eventoValido(evento, "prod_events_OcHnIzeBl5socpwByQ4hA52Em3USQ93Z")).isTrue();
        assertThat(Wompi.eventoValido(evento, "otro")).isFalse();
    }

    @Test
    void catalogoDeStartAiSaleDeLaBaseDeDatos() throws Exception {
        // V10 siembra los 11 módulos publicados; la web no depende del CRM para mostrarlos.
        mvc.perform(get("/api/catalogo/servicios")).andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.length()").value(11))
                .andExpect(jsonPath("$.data[0].idCatalogo").value("ANG-01"))
                .andExpect(jsonPath("$.data[0].setupFee").value(1500000))
                .andExpect(jsonPath("$.combos").isArray());

        // Cotización en el servidor: NEXUS (1.500.000 + 300.000/mes) ×1 y Nucleus (900.000) ×2; precio del navegador ignorado.
        mvc.perform(post("/api/catalogo/cotizar").contentType(MediaType.APPLICATION_JSON).content("""
                        {"items":[{"idCatalogo":"ANG-01","cantidad":1,"price":1},{"idCatalogo":"ANG-02","cantidad":2},{"idCatalogo":"NO-EXISTE"}]}"""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lineas.length()").value(2))
                .andExpect(jsonPath("$.implementacion").value(3300000))
                .andExpect(jsonPath("$.iva").value(627000))
                .andExpect(jsonPath("$.total").value(3927000))
                .andExpect(jsonPath("$.mensualidad").value(300000));
    }

    @Autowired org.springframework.jdbc.core.JdbcTemplate jdbc;

    @Test
    void loQueCambiaEnLaBaseDeDatosSaleEnElPortal() throws Exception {
        // Start AI: el módulo editado en catalogo_ai cambia en el catálogo y en la cotización.
        String datos = jdbc.queryForObject("SELECT datos FROM catalogo_ai WHERE tipo = 'servicio' AND id_catalogo = 'ANG-02'", String.class);
        jdbc.update("UPDATE catalogo_ai SET datos = ? WHERE tipo = 'servicio' AND id_catalogo = 'ANG-02'",
                datos.replace("\"name\":\"Nucleus\"", "\"name\":\"Nucleus Pro\"").replace("\"price\":900000", "\"price\":950000"));
        mvc.perform(get("/api/catalogo/servicios")).andExpect(jsonPath("$.data[1].name").value("Nucleus Pro"));
        mvc.perform(post("/api/catalogo/cotizar").contentType(MediaType.APPLICATION_JSON).content("{\"items\":[{\"idCatalogo\":\"ANG-02\"}]}"))
                .andExpect(jsonPath("$.lineas[0].nombre").value("Nucleus Pro")).andExpect(jsonPath("$.implementacion").value(950000));
        // Se deja como estaba para las demás pruebas.
        jdbc.update("UPDATE catalogo_ai SET datos = ? WHERE tipo = 'servicio' AND id_catalogo = 'ANG-02'", datos);
    }

    @Test
    void compraCompletaConWebhookFirmado() throws Exception {
        // Sin catálogo en el backend (IOT-CAT-03): la tienda lee el feed del CRM.
        mvc.perform(get("/api/tienda/productos")).andExpect(status().is4xxClientError());

        // El precio que manda el navegador se ignora.
        String body = """
                {"cliente":{"nombre":"Ana Pérez","email":"ana@example.com","telefono":"3001234567"},
                 "direccion":{"departamento":"Antioquia","ciudad":"Medellín","linea1":"Cra 1 # 2-3"},
                 "items":[{"slug":"PRD-SIOT-STRT3","cantidad":2,"precio":1},{"slug":"PRD-SIOT-STRT8","cantidad":1},{"slug":"prd-siot-strt10","cantidad":2}],
                 "aceptaTerminos":true}""";
        // Pagar exige sesión: sin cuenta, 401.
        mvc.perform(post("/api/pedidos").contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isUnauthorized());
        String cliente = token(mvc.perform(post("/usuarios/crear").contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\":\"Ana\",\"correo\":\"ana@example.com\",\"contrasena\":\"una-clave-larga\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
        String bearer = "Bearer " + cliente;
        String res = mvc.perform(post("/api/pedidos").header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.total").value(2 * 153051 + 7997 + 2 * 19200))
                .andReturn().getResponse().getContentAsString();
        JsonNode out = mapper.readTree(res);
        String codigo = out.get("codigo").asText();
        String url = out.get("checkoutUrl").asText();
        assertThat(url).contains("public-key=pub_test_x").contains("amount-in-cents=35249900").contains("signature:integrity=");
        String referencia = url.replaceAll(".*reference=([^&]+).*", "$1");

        mvc.perform(post("/api/pedidos").header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON).content(body.replace("PRD-SIOT-STRT3", "NOEXISTE")))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").value(org.hamcrest.Matchers.containsString("NOEXISTE")));
        // Accesorio sin GPS: se rechaza (antes se podía quitar el GPS del carrito y pagar lo demás).
        mvc.perform(post("/api/pedidos").header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON)
                        .content(body.replace("\"slug\":\"PRD-SIOT-STRT3\",\"cantidad\":2,\"precio\":1", "\"slug\":\"PRD-SIOT-STRT8\",\"cantidad\":1")))
                .andExpect(status().isUnprocessableEntity()).andExpect(jsonPath("$.error").value(org.hamcrest.Matchers.containsString("GPS")));
        // Ya no se venden planes de rastreo (22 nov 2026).
        mvc.perform(post("/api/pedidos").header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON)
                        .content(body.replace("\"slug\":\"PRD-SIOT-STRT8\",\"cantidad\":1", "\"slug\":\"plan-start-carro-3\",\"cantidad\":2")))
                .andExpect(status().isBadRequest());
        // Cada producto necesita lo que lo hace funcionar: el teleportero sin su fuente se rechaza.
        mvc.perform(post("/api/pedidos").header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON)
                        .content(body.replace("{\"slug\":\"PRD-SIOT-STRT3\",\"cantidad\":2,\"precio\":1},{\"slug\":\"PRD-SIOT-STRT8\",\"cantidad\":1},{\"slug\":\"prd-siot-strt10\",\"cantidad\":2}", "{\"slug\":\"prd-siot-strt201\",\"cantidad\":1}")))
                .andExpect(status().isUnprocessableEntity()).andExpect(jsonPath("$.error").value(org.hamcrest.Matchers.containsString("STRT202")));
        // Un kit de casa (control de acceso) no necesita GPS.
        mvc.perform(post("/api/pedidos").header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON)
                        .content(body.replace("{\"slug\":\"PRD-SIOT-STRT3\",\"cantidad\":2,\"precio\":1},{\"slug\":\"PRD-SIOT-STRT8\",\"cantidad\":1},{\"slug\":\"prd-siot-strt10\",\"cantidad\":2}", "{\"slug\":\"prd-siot-strt100\",\"cantidad\":1}")))
                .andExpect(status().isCreated());
        // Reintentar el pago de un pedido pendiente no crea otro pedido.
        mvc.perform(post("/api/pedidos/" + codigo + "/pago").header("Authorization", bearer)).andExpect(status().isOk())
                .andExpect(jsonPath("$.codigo").value(codigo)).andExpect(jsonPath("$.checkoutUrl").exists());
        mvc.perform(post("/api/pedidos").header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON).content(body.replace("true}", "false}")))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.aceptaTerminos").exists());

        String evento = eventoFirmado(referencia, 35249900, "APPROVED", "test_events_x");
        mvc.perform(post("/api/pagos/wompi/eventos").contentType(MediaType.APPLICATION_JSON)
                .content(eventoFirmado(referencia, 35249900, "APPROVED", "secreto-falso"))).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/pagos/wompi/eventos").contentType(MediaType.APPLICATION_JSON).content(evento)).andExpect(status().isOk());
        mvc.perform(post("/api/pagos/wompi/eventos").contentType(MediaType.APPLICATION_JSON).content(evento)).andExpect(status().isOk());

        mvc.perform(get("/api/pedidos/" + codigo)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/pedidos/" + codigo).header("Authorization", bearer)).andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("PAGADO")).andExpect(jsonPath("$.envio").value("POR_DESPACHAR"))
                .andExpect(jsonPath("$.nombre").value("Ana")).andExpect(jsonPath("$.email").doesNotExist());
        assertThat(envios.findByEstado("POR_DESPACHAR")).hasSize(1); // el evento repetido no duplica
        assertThat(outbox.findAll()).extracting("accion").filteredOn(a -> a.toString().endsWith("Pedido"))
                .containsExactly("registrarPedido", "registrarPedido", "actualizarPedido"); // el segundo: el kit de casa

        // Admin
        mvc.perform(get("/api/admin/resumen")).andExpect(status().isUnauthorized());
        mvc.perform(get("/usuarios/traer")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/resumen").header("Authorization", bearer)).andExpect(status().isForbidden());
        // Mis pedidos: sin sesión 401; con sesión, los dos pedidos creados (el principal y el kit de casa).
        mvc.perform(get("/api/cuenta/pedidos")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/cuenta/pedidos").header("Authorization", bearer))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(2));
        // La dirección del último pedido se ofrece en el siguiente checkout.
        mvc.perform(get("/api/cuenta/direccion").header("Authorization", bearer))
                .andExpect(jsonPath("$.ciudad").value("Medellín")).andExpect(jsonPath("$.linea1").value("Cra 1 # 2-3"));
        // Otra cuenta no ve ni paga pedidos ajenos (404, no revela que existen).
        String otra = "Bearer " + token(mvc.perform(post("/usuarios/crear").contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\":\"Beto\",\"correo\":\"beto@example.com\",\"contrasena\":\"otra-clave-larga\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
        mvc.perform(get("/api/pedidos/" + codigo).header("Authorization", otra)).andExpect(status().isNotFound());
        mvc.perform(post("/api/pedidos/" + codigo + "/pago").header("Authorization", otra)).andExpect(status().isNotFound());
        String admin = token(mvc.perform(post("/usuarios/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"correo\":\"admin@startiot.co\",\"contrasena\":\"clave-admin-de-prueba\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        mvc.perform(get("/api/admin/resumen").header("Authorization", "Bearer " + admin)).andExpect(status().isOk())
                .andExpect(jsonPath("$.ventas").value(352499)).andExpect(jsonPath("$.porDespachar").value(1))
                // El feed no trae costo (IOT-CAT-06): 3 líneas vendidas sin costo, y el admin lo dice.
                .andExpect(jsonPath("$.costoVendido").value(0)).andExpect(jsonPath("$.lineasSinCosto").value(3));
        // El costo sale de la línea del pedido (pedido_item.costo_unitario), no de la tabla producto.
        jdbc.update("UPDATE pedido_item SET costo_unitario = 100000 WHERE slug = 'prd-siot-strt3'");
        mvc.perform(get("/api/admin/resumen").header("Authorization", "Bearer " + admin))
                .andExpect(jsonPath("$.costoVendido").value(200000)).andExpect(jsonPath("$.lineasSinCosto").value(2));
        mvc.perform(get("/api/pedidos/" + codigo).header("Authorization", bearer)).andExpect(jsonPath("$.items[0].costoUnitario").doesNotExist());
        for (String vista : new String[]{"pedidos", "envios", "pagos", "gastos", "medios"}) {
            mvc.perform(get("/api/admin/" + vista).header("Authorization", "Bearer " + admin)).andExpect(status().isOk());
        }
        mvc.perform(get("/api/admin/pedidos").header("Authorization", "Bearer " + admin)).andExpect(jsonPath("$[?(@.codigo == '" + codigo + "')].items").value(org.hamcrest.Matchers.contains(5)));
        mvc.perform(put("/api/admin/pedidos/" + codigo + "/envio").header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"estado\":\"DESPACHADO\",\"transportadora\":\"Servientrega\",\"guia\":\"123\"}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/pedidos/" + codigo).header("Authorization", bearer)).andExpect(jsonPath("$.estado").value("DESPACHADO")).andExpect(jsonPath("$.guia").value("123"));
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
    }

    @Test
    void registrosDeOtrasLineasVanAlCrmUnaVez() throws Exception {
        String aw = "{\"linea\":\"agentwallet\",\"nombre\":\"Luis\",\"email\":\"Luis@Example.com\",\"aceptaDatos\":true}";
        mvc.perform(post("/api/registros").contentType(MediaType.APPLICATION_JSON).content(aw))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.tipo").value("referido"))
                .andExpect(jsonPath("$.codigoReferido").value("STARTIOT")).andExpect(jsonPath("$.url").exists());
        // Repetir (mismo correo, otra mayúscula) devuelve el mismo registro y no vuelve a encolar.
        mvc.perform(post("/api/registros").contentType(MediaType.APPLICATION_JSON).content(aw.replace("Luis@", "luis@")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.nuevo").value(false));
        mvc.perform(post("/api/registros").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"linea\":\"driveflow\",\"nombre\":\"Luis\",\"email\":\"luis@example.com\",\"aceptaDatos\":true}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.tipo").value("lista_espera")).andExpect(jsonPath("$.codigoReferido").doesNotExist());
        mvc.perform(post("/api/registros").contentType(MediaType.APPLICATION_JSON).content(aw.replace("true", "false")))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/registros").contentType(MediaType.APPLICATION_JSON).content(aw.replace("agentwallet", "otra")))
                .andExpect(status().isBadRequest());
        assertThat(outbox.findAll()).filteredOn(o -> o.getAccion().equals("registrarContacto") && o.getPayload().contains("luis@example.com")).hasSize(2);
    }

    @Test
    void leadsYCuentasLleganAlCrmPorLaCola() throws Exception {
        // Lead de cotización: se acepta aunque el CRM no esté configurado y queda en la cola.
        mvc.perform(post("/api/leads").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"contacto\":\"Ana\",\"email\":\"ana@empresa.co\",\"origenLead\":\"landing_saas\",\"apiKey\":\"x\",\"productos\":[{\"nombre\":\"NEXUS\",\"idCatalogo\":\"ANG-01\",\"precioUnitario\":1}]}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.success").value(true)).andExpect(jsonPath("$.id").exists());
        mvc.perform(post("/api/leads").contentType(MediaType.APPLICATION_JSON).content("{\"contacto\":\"Ana\",\"email\":\"malo\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/leads").contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"ana@empresa.co\"}"))
                .andExpect(status().isBadRequest());
        var lead = outbox.findAll().stream().filter(o -> o.getAccion().equals("crearLead")).findFirst().orElseThrow();
        assertThat(lead.getPayload()).contains("NEXUS").contains("\"total\":1785000").doesNotContain("apiKey");
        // Cuenta nueva → contacto de Start IoT en el CRM.
        mvc.perform(post("/usuarios/crear").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nombre\":\"Rosa\",\"correo\":\"rosa@correo.co\",\"contrasena\":\"clave-segura-1\"}"))
                .andExpect(status().isCreated());
        assertThat(outbox.findAll()).anyMatch(o -> o.getPayload().contains("rosa@correo.co") && o.getPayload().contains("\"cuenta\""));
    }

    @Test
    void conElFeedCaidoElPedidoNoSeCreaConPreciosViejos() throws Exception {
        String bearer = "Bearer " + token(mvc.perform(post("/usuarios/crear").contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\":\"Dani\",\"correo\":\"dani@example.com\",\"contrasena\":\"clave-larga-dani\"}"))
                .andReturn().getResponse().getContentAsString());
        long antes = pedidosRepo.count();
        org.springframework.test.util.ReflectionTestUtils.setField(precios, "cache", null); // como si el TTL hubiera vencido
        org.mockito.Mockito.when(crm.get("productos")).thenThrow(new java.io.IOException("CRM respondió HTTP 500"));
        mvc.perform(post("/api/pedidos").header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON).content("""
                        {"cliente":{"nombre":"Dani","email":"dani@example.com","telefono":"3001234567"},
                         "direccion":{"departamento":"Antioquia","ciudad":"Medellín","linea1":"Cra 1 # 2-3"},
                         "items":[{"slug":"prd-siot-strt100","cantidad":1}],"aceptaTerminos":true}"""))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.error").value(org.hamcrest.Matchers.containsString("precios")));
        assertThat(pedidosRepo.count()).isEqualTo(antes);
        org.springframework.test.util.ReflectionTestUtils.setField(precios, "cache", null);
    }

    @Test
    void sinPagoHabilitadoElCheckoutResponde503() throws Exception {
        // Así queda en todos los ambientes mientras no haya pasarela aprobada (app.checkout-habilitado=false por defecto).
        org.springframework.test.util.ReflectionTestUtils.setField(tienda, "checkoutHabilitado", false);
        try {
            String bearer = "Bearer " + token(mvc.perform(post("/usuarios/crear").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"nombre\":\"Caro\",\"correo\":\"caro@example.com\",\"contrasena\":\"clave-larga-caro\"}"))
                    .andReturn().getResponse().getContentAsString());
            mvc.perform(post("/api/pedidos").header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON).content("""
                            {"cliente":{"nombre":"Caro","email":"caro@example.com","telefono":"3001234567"},
                             "direccion":{"departamento":"Antioquia","ciudad":"Medellín","linea1":"Cra 1 # 2-3"},
                             "items":[{"slug":"prd-siot-strt100","cantidad":1}],"aceptaTerminos":true}"""))
                    .andExpect(status().isServiceUnavailable());
            mvc.perform(post("/api/pedidos/SIO-00000000/pago").header("Authorization", bearer)).andExpect(status().isServiceUnavailable());
            // Tampoco hay rutas viejas del catálogo ni del guardado de kits contra la base anterior.
            mvc.perform(post("/api/kits").contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().is4xxClientError());
            mvc.perform(get("/internal/productos").header("X-Internal-Token", "token-interno-de-prueba")).andExpect(status().is4xxClientError());
        } finally {
            org.springframework.test.util.ReflectionTestUtils.setField(tienda, "checkoutHabilitado", true);
        }
    }

    private String token(String json) throws Exception {
        return mapper.readTree(json).get("token").asText();
    }

    private String eventoFirmado(String referencia, long centavos, String estado, String secreto) throws Exception {
        String id = "tx-1";
        long ts = 1700000000L;
        String checksum = java.util.HexFormat.of().formatHex(java.security.MessageDigest.getInstance("SHA-256")
                .digest((id + estado + centavos + ts + secreto).getBytes(java.nio.charset.StandardCharsets.UTF_8)));
        return """
                {"event":"transaction.updated","data":{"transaction":{"id":"%s","status":"%s","amount_in_cents":%d,"reference":"%s","payment_method_type":"CARD"}},
                 "signature":{"properties":["transaction.id","transaction.status","transaction.amount_in_cents"],"checksum":"%s"},"timestamp":%d}"""
                .formatted(id, estado, centavos, referencia, checksum, ts);
    }
}
