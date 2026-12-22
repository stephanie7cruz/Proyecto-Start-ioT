package com.StartIot.StartIot;

import com.StartIot.StartIot.pago.Wompi;
import com.StartIot.StartIot.repository.Repos.EnvioRepo;
import com.StartIot.StartIot.repository.Repos.OutboxRepo;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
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
        "alta.verificada=true",
        "spring.datasource.url=${test.jdbc:jdbc:h2:mem:test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH}",
        "wompi.public-key=pub_test_x", "wompi.integrity-secret=test_integrity_x", "wompi.events-secret=test_events_x",
        "app.admin.email=admin@startiot.co", "app.admin.password=clave-admin-de-prueba", "app.tick-ms=3600000",
        "app.internal-token=token-interno-de-prueba"})
@AutoConfigureMockMvc
class StartIotApplicationTests {

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    com.StartIot.StartIot.controller.CorreoAlta buzon;
    @Autowired org.springframework.jdbc.core.JdbcTemplate db;

    private String solicitar(String correo) throws Exception {
        var recibido = new java.util.concurrent.atomic.AtomicReference<String>();
        org.mockito.Mockito.doAnswer(inv -> {
            recibido.set(inv.getArgument(1));
            return null;
        }).when(buzon).entregar(org.mockito.Mockito.eq(correo), org.mockito.Mockito.anyString());
        mvc.perform(post("/usuarios/crear").contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(java.util.Map.of("correo", correo, "aceptaDatos", true))))
                .andExpect(status().isAccepted()).andExpect(content().json("{\"estado\":\"solicitado\"}", true));
        return recibido.get();
    }

    private org.springframework.test.web.servlet.ResultActions verificar(String correo, String codigo) throws Exception {
        return mvc.perform(post("/usuarios/verificar").contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsString(java.util.Map.of("correo", correo, "codigo", codigo))));
    }

    private org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder completar(String json, String permiso)
            throws Exception {
        var datos = (com.fasterxml.jackson.databind.node.ObjectNode) mapper.readTree(json);
        return post("/usuarios/completar").contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsString(datos.put("permiso", permiso).put("aceptaDatos", true)));
    }

    private org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder alta(String json) throws Exception {
        String correo = mapper.readTree(json).get("correo").asText();
        String respuesta = verificar(correo, solicitar(correo)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return completar(json, mapper.readTree(respuesta).get("permiso").asText());
    }

    @Test
    void propiedadCaducidadYUsoUnico() throws Exception {
        String correo = "alta@example.invalid";
        String datos = """
                {"nombre":"Demo","correo":"alta@example.invalid","contrasena":"clave-ficticia"}
                """;
        String vencido = solicitar(correo);
        db.update("UPDATE alta_correo SET vence = CURRENT_TIMESTAMP");
        verificar(correo, vencido).andExpect(status().isBadRequest());
        String codigo = solicitar(correo);
        verificar("otro@example.invalid", codigo).andExpect(status().isBadRequest());
        mvc.perform(completar(datos, codigo)).andExpect(status().isBadRequest());
        var res = verificar(correo, codigo).andExpect(status().isOk()).andExpect(jsonPath("$.token").doesNotExist());
        verificar(correo, codigo).andExpect(status().isBadRequest());
        String permiso = mapper.readTree(res.andReturn().getResponse().getContentAsString()).get("permiso").asText();
        db.update("UPDATE alta_correo SET vence = CURRENT_TIMESTAMP");
        mvc.perform(completar(datos, permiso)).andExpect(status().isBadRequest());
        var pendiente = alta(datos.replace("clave-ficticia", "segunda-clave"));
        var alta = alta(datos);
        mvc.perform(alta).andExpect(status().isCreated()).andExpect(jsonPath("$.token").isNotEmpty());
        mvc.perform(alta).andExpect(status().isBadRequest());
        mvc.perform(pendiente).andExpect(status().isBadRequest());
        mvc.perform(pendiente).andExpect(status().isBadRequest());
        String otro = solicitar(correo);
        verificar(correo, otro).andExpect(content().json("{\"estado\":\"ingresar\"}", true));
        verificar(correo, otro).andExpect(status().isBadRequest());
        mvc.perform(post("/usuarios/login").contentType(MediaType.APPLICATION_JSON).content(datos))
                .andExpect(status().isOk());
        assertThat(outbox.findAll()).filteredOn(o -> o.getPayload().contains(correo)).hasSize(1);
    }

    private void enviarDesde(String correo, String ip, String reenviado) throws Exception {
        mvc.perform(post("/usuarios/crear").with(req -> { req.setRemoteAddr(ip); return req; })
                        .header("X-Forwarded-For", reenviado).contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(java.util.Map.of("correo", correo, "aceptaDatos", true))))
                .andExpect(status().isAccepted()).andExpect(content().json("{\"estado\":\"solicitado\"}", true));
    }

    @Autowired com.StartIot.StartIot.repository.Repos.RegistroRepo registros;

    @Test
    void altaVerificadaExigeAutorizacion() throws Exception {
        String correo = "autoriza@example.invalid";
        for (String extra : java.util.List.of("", ",\"aceptaDatos\":false", ",\"aceptaDatos\":null"))
            mvc.perform(post("/usuarios/crear").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"correo\":\"" + correo + "\"" + extra + "}")).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error").value("Debes autorizar el tratamiento de datos"));
        org.mockito.Mockito.verifyNoInteractions(buzon);
        String permiso = mapper.readTree(verificar(correo, solicitar(correo)).andReturn().getResponse().getContentAsString())
                .get("permiso").asText();
        String datos = "{\"nombre\":\"Demo\",\"correo\":\"" + correo + "\",\"contrasena\":\"clave-ficticia\",\"permiso\":\"" + permiso + "\"%s}";
        mvc.perform(post("/usuarios/completar").contentType(MediaType.APPLICATION_JSON).content(datos.formatted("")))
                .andExpect(status().isBadRequest());
        // El rechazo no gasta el permiso.
        mvc.perform(post("/usuarios/completar").contentType(MediaType.APPLICATION_JSON).content(datos.formatted(",\"aceptaDatos\":true")))
                .andExpect(status().isCreated());
        var evidencia = registros.findByEmailAndLineaAndTipo(correo, "startiot", "cuenta").orElseThrow();
        assertThat(evidencia.getCreadoEn()).isNotNull();
        assertThat(outbox.findAll()).anyMatch(o -> o.getPayload().contains(evidencia.getCodigo()) && o.getPayload().contains(correo));
    }

    private void desde(String correo, String... reenviado) throws Exception {
        var peticion = post("/usuarios/crear").with(req -> { req.setRemoteAddr("169.254.169.126"); return req; })
                .contentType(MediaType.APPLICATION_JSON).content("{\"correo\":\"" + correo + "\",\"aceptaDatos\":true}");
        for (String valor : reenviado) peticion.header("X-Forwarded-For", valor);
        mvc.perform(peticion).andExpect(status().isAccepted()).andExpect(content().json("{\"estado\":\"solicitado\"}", true));
    }

    @Test
    void limitePorVisitanteTrasCloudRun() throws Exception {
        var destino = org.springframework.test.util.AopTestUtils.getUltimateTargetObject(controlador);
        Object normal = org.springframework.test.util.ReflectionTestUtils.getField(destino, "origen");
        org.springframework.test.util.ReflectionTestUtils.setField(destino, "origen", new Origen(null, "startiot-api"));
        try {
            for (int i = 0; i < 30; i++) desde("a" + i + "@example.invalid", "203.0.113.7");
            desde("a30@example.invalid", "203.0.113.7");
            // Falsificar la cabecera, en una o varias líneas, no da otro cupo ni gasta el ajeno.
            desde("a31@example.invalid", "198.51.100.9, 203.0.113.7");
            org.mockito.Mockito.verify(buzon, org.mockito.Mockito.times(30)).entregar(
                    org.mockito.Mockito.startsWith("a"), org.mockito.Mockito.anyString());
            // Dos líneas de X-Forwarded-For con valores siempre nuevos no dan cupo nuevo: comparten uno solo.
            for (int i = 0; i <= 30; i++) desde("m" + i + "@example.invalid", "203.0.113." + i, "9.9.9." + i);
            org.mockito.Mockito.verify(buzon, org.mockito.Mockito.times(30)).entregar(
                    org.mockito.Mockito.startsWith("m"), org.mockito.Mockito.anyString());
            desde("b0@example.invalid", "203.0.113.7, 198.51.100.9");
            org.mockito.Mockito.verify(buzon).entregar(org.mockito.Mockito.eq("b0@example.invalid"), org.mockito.Mockito.anyString());
        } finally {
            org.springframework.test.util.ReflectionTestUtils.setField(destino, "origen", normal);
        }
    }

    @Test
    void elEnvioVaFueraDeLaTransaccion() throws Exception {
        var dentro = new java.util.concurrent.atomic.AtomicBoolean(true);
        org.mockito.Mockito.doAnswer(inv -> {
            dentro.set(org.springframework.transaction.support.TransactionSynchronizationManager.isActualTransactionActive());
            return null;
        }).when(buzon).entregar(org.mockito.Mockito.eq("lento@example.invalid"), org.mockito.Mockito.anyString());
        mvc.perform(post("/usuarios/crear").contentType(MediaType.APPLICATION_JSON)
                .content("{\"correo\":\"lento@example.invalid\",\"aceptaDatos\":true}")).andExpect(status().isAccepted());
        // Un proveedor lento ya no retiene bloqueos de alta_mutex ni una conexión del grupo.
        assertThat(dentro.get()).isFalse();
        // Si la entrega falla, el código no queda vivo.
        org.mockito.Mockito.doThrow(new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE))
                .when(buzon).entregar(org.mockito.Mockito.eq("cae@example.invalid"), org.mockito.Mockito.anyString());
        long antes = db.queryForObject("SELECT COUNT(*) FROM alta_correo", Long.class);
        mvc.perform(post("/usuarios/crear").contentType(MediaType.APPLICATION_JSON)
                .content("{\"correo\":\"cae@example.invalid\",\"aceptaDatos\":true}")).andExpect(status().isServiceUnavailable());
        assertThat(db.queryForObject("SELECT COUNT(*) FROM alta_correo", Long.class)).isEqualTo(antes);
    }

    @Test
    void otroNoAnulaElPermisoYaVerificado() throws Exception {
        String correo = "victima@example.invalid";
        String permiso = mapper.readTree(verificar(correo, solicitar(correo)).andReturn().getResponse().getContentAsString())
                .get("permiso").asText();
        enviarDesde(correo, "192.0.2.200", "198.51.100.200");  // un tercero pide otro código para ese correo
        mvc.perform(completar("{\"nombre\":\"Victima\",\"correo\":\"" + correo + "\",\"contrasena\":\"clave-ficticia\"}", permiso))
                .andExpect(status().isCreated());
    }

    @org.springframework.test.context.bean.override.mockito.MockitoSpyBean
    org.springframework.security.crypto.password.PasswordEncoder encoder;

    private org.springframework.test.web.servlet.ResultActions entrar(String ip, String correo, String clave) throws Exception {
        return mvc.perform(post("/usuarios/login").with(req -> { req.setRemoteAddr(ip); return req; })
                .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("correo", correo, "contrasena", clave))));
    }

    @Test
    void loginLimitaFallosYNoRevelaPorTiempo() throws Exception {
        // Correo inexistente: también se compara un hash (mismo coste que una cuenta real).
        org.mockito.Mockito.clearInvocations(encoder);
        entrar("192.0.2.150", "nadie@example.invalid", "clave-cualquiera").andExpect(status().isUnauthorized());
        org.mockito.Mockito.verify(encoder).matches(org.mockito.Mockito.eq("clave-cualquiera"), org.mockito.Mockito.anyString());
        for (int i = 1; i < 10; i++) entrar("192.0.2." + (150 + i), "nadie@example.invalid", "x" + i).andExpect(status().isUnauthorized());
        entrar("192.0.2.170", "nadie@example.invalid", "otra").andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.error").value("Demasiados intentos. Intenta más tarde."));
        // Por visitante: 30 fallos con correos distintos y el siguiente, aunque sea el admin con su clave, espera.
        for (int i = 0; i < 30; i++) entrar("192.0.2.180", "n" + i + "@example.invalid", "x").andExpect(status().isUnauthorized());
        entrar("192.0.2.180", "admin@startiot.co", "clave-admin-de-prueba").andExpect(status().isTooManyRequests());
        entrar("192.0.2.181", "admin@startiot.co", "clave-admin-de-prueba").andExpect(status().isOk());
        db.update("DELETE FROM alta_envio WHERE destino = 'limite'");
    }

    @Autowired com.StartIot.StartIot.crm.CrmController crmController;

    /** Lanza n peticiones a la vez y devuelve los estados HTTP. */
    private java.util.List<Integer> aLaVez(int n, java.util.function.IntFunction<org.springframework.test.web.servlet.RequestBuilder> peticion)
            throws Exception {
        var salida = new java.util.concurrent.CountDownLatch(1);
        try (var hilos = java.util.concurrent.Executors.newFixedThreadPool(n)) {
            var futuros = new java.util.ArrayList<java.util.concurrent.Future<Integer>>();
            for (int i = 0; i < n; i++) {
                int k = i;
                futuros.add(hilos.submit(() -> {
                    salida.await();
                    return mvc.perform(peticion.apply(k)).andReturn().getResponse().getStatus();
                }));
            }
            salida.countDown();
            var estados = new java.util.ArrayList<Integer>();
            for (var f : futuros) estados.add(f.get());
            return estados;
        }
    }

    @Test
    void topesAtomicosConPeticionesSimultaneas() throws Exception {
        // 40 fallos a la vez contra el mismo correo, desde IP distintas: pasan 10, el resto espera.
        var login = aLaVez(40, i -> post("/usuarios/login").with(req -> { req.setRemoteAddr("198.18.0." + i); return req; })
                .contentType(MediaType.APPLICATION_JSON).content("{\"correo\":\"rafaga@example.invalid\",\"contrasena\":\"x" + i + "\"}"));
        assertThat(login.stream().filter(s -> s == 401)).hasSize(10);
        assertThat(login.stream().filter(s -> s == 429)).hasSize(30);
        // 40 fallos a la vez desde el mismo visitante con correos distintos: pasan 30.
        var visitante = aLaVez(40, i -> post("/usuarios/login").with(req -> { req.setRemoteAddr("198.18.1.1"); return req; })
                .contentType(MediaType.APPLICATION_JSON).content("{\"correo\":\"r" + i + "@example.invalid\",\"contrasena\":\"x\"}"));
        assertThat(visitante.stream().filter(s -> s == 401)).hasSize(30);
        String lead = "{\"contacto\":\"Ana\",\"email\":\"rafaga@empresa.co\",\"aceptaDatos\":true}";
        var leads = aLaVez(30, i -> post("/api/leads").with(req -> { req.setRemoteAddr("198.18.2.1"); return req; })
                .contentType(MediaType.APPLICATION_JSON).content(lead));
        assertThat(leads.stream().filter(s -> s == 200)).hasSize(10);
        String reg = "{\"linea\":\"driveflow\",\"nombre\":\"Rafaga\",\"email\":\"r%d@empresa.co\",\"aceptaDatos\":true}";
        var regs = aLaVez(30, i -> post("/api/registros").with(req -> { req.setRemoteAddr("198.18.3.1"); return req; })
                .contentType(MediaType.APPLICATION_JSON).content(reg.formatted(i)));
        assertThat(regs.stream().filter(s -> s == 200)).hasSize(10);
        assertThat(regs.stream().filter(s -> s == 429)).hasSize(20);
        db.update("DELETE FROM alta_envio WHERE destino = 'limite'");
    }

    @Test
    void entrarBienBorraLosFallosDeEseCorreo() throws Exception {
        for (int i = 0; i < 9; i++) entrar("192.0.2.140", "admin@startiot.co", "mala" + i).andExpect(status().isUnauthorized());
        entrar("192.0.2.141", "admin@startiot.co", "clave-admin-de-prueba").andExpect(status().isOk());
        for (int i = 0; i < 9; i++) entrar("192.0.2.142", "admin@startiot.co", "otra" + i).andExpect(status().isUnauthorized());
        entrar("192.0.2.143", "admin@startiot.co", "clave-admin-de-prueba").andExpect(status().isOk());
        db.update("DELETE FROM alta_envio WHERE destino = 'limite'");
    }

    @Test
    void leadsYRegistrosTienenTopePorVisitante() throws Exception {
        String lead = "{\"contacto\":\"Ana\",\"email\":\"tope@empresa.co\",\"aceptaDatos\":true}";
        for (int i = 0; i < 10; i++)
            mvc.perform(post("/api/leads").with(req -> { req.setRemoteAddr("192.0.2.190"); return req; })
                    .contentType(MediaType.APPLICATION_JSON).content(lead)).andExpect(status().isOk());
        mvc.perform(post("/api/leads").with(req -> { req.setRemoteAddr("192.0.2.190"); return req; })
                .contentType(MediaType.APPLICATION_JSON).content(lead)).andExpect(status().isTooManyRequests());
        String reg = "{\"linea\":\"driveflow\",\"nombre\":\"Tope\",\"email\":\"tope@empresa.co\",\"aceptaDatos\":true}";
        for (int i = 0; i < 10; i++)
            mvc.perform(post("/api/registros").with(req -> { req.setRemoteAddr("192.0.2.191"); return req; })
                    .contentType(MediaType.APPLICATION_JSON).content(reg)).andExpect(status().isOk());
        mvc.perform(post("/api/registros").with(req -> { req.setRemoteAddr("192.0.2.191"); return req; })
                .contentType(MediaType.APPLICATION_JSON).content(reg)).andExpect(status().isTooManyRequests());
        db.update("DELETE FROM alta_envio WHERE destino = 'limite'");
    }

    @Test
    void limitesPorCorreoYOrigen() throws Exception {
        String correo = "tope@example.invalid";
        for (int i = 1; i <= 6; i++)
            enviarDesde(i == 6 ? correo.toUpperCase(java.util.Locale.ROOT) : correo, "192.0.2." + i, "198.51.100.1");
        org.mockito.Mockito.verify(buzon, org.mockito.Mockito.times(5)).entregar(
                org.mockito.Mockito.eq(correo), org.mockito.Mockito.anyString());
        for (int i = 1; i <= 31; i++)
            enviarDesde("ip" + i + "@example.invalid", "192.0.2.90", "198.51.100." + i);
        org.mockito.Mockito.verify(buzon, org.mockito.Mockito.times(30)).entregar(
                org.mockito.Mockito.startsWith("ip"), org.mockito.Mockito.anyString());
        db.update("UPDATE alta_envio SET vence = CURRENT_TIMESTAMP");
        enviarDesde(correo, "192.0.2.90", "198.51.100.1");
        org.mockito.Mockito.verify(buzon, org.mockito.Mockito.times(6)).entregar(
                org.mockito.Mockito.eq(correo), org.mockito.Mockito.anyString());
    }

    @Test
    void reenvioYFinalizacionConcurrente() throws Exception {
        String correo = "carrera@example.invalid";
        String viejo = solicitar(correo);
        String nuevo = solicitar(correo);
        verificar(correo, viejo).andExpect(status().isBadRequest());
        String permiso = mapper.readTree(verificar(correo, nuevo).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).get("permiso").asText();
        String datos = """
                {"nombre":"Prueba","correo":"carrera@example.invalid","contrasena":"clave-ficticia"}
                """;
        var barrera = new java.util.concurrent.CyclicBarrier(2);
        java.util.concurrent.Callable<Integer> finalizar = () -> {
            barrera.await(10, java.util.concurrent.TimeUnit.SECONDS);
            return mvc.perform(completar(datos, permiso)).andReturn().getResponse().getStatus();
        };
        try (var pool = java.util.concurrent.Executors.newFixedThreadPool(2)) {
            var a = pool.submit(finalizar);
            var b = pool.submit(finalizar);
            assertThat(java.util.List.of(a.get(), b.get())).containsExactlyInAnyOrder(201, 400);
        }
        assertThat(outbox.findAll()).filteredOn(o -> o.getPayload().contains(correo)).hasSize(1);
    }

    @Test
    void limiteSimultaneo() throws Exception {
        String correo = "simultaneo@example.invalid";
        var barrera = new java.util.concurrent.CyclicBarrier(6);
        try (var pool = java.util.concurrent.Executors.newFixedThreadPool(6)) {
            var tareas = new java.util.ArrayList<java.util.concurrent.Future<Void>>();
            for (int i = 0; i < 6; i++) {
                String origen = "203.0.113." + (i + 1);
                tareas.add(pool.submit(() -> {
                    barrera.await(10, java.util.concurrent.TimeUnit.SECONDS);
                    enviarDesde(correo, origen, "192.0.2.1");
                    return null;
                }));
            }
            for (var tarea : tareas) tarea.get();
        }
        org.mockito.Mockito.verify(buzon, org.mockito.Mockito.times(5)).entregar(
                org.mockito.Mockito.eq(correo), org.mockito.Mockito.anyString());
    }

    @Autowired com.StartIot.StartIot.controller.UsuarioController controlador;

    @Test
    void compatibilidadAltaAnterior() throws Exception {
        String datos = """
                {"nombre":"Compat","correo":"compat@example.invalid","contrasena":"clave-ficticia"}
                """;
        var destino = org.springframework.test.util.AopTestUtils.getUltimateTargetObject(controlador);
        org.springframework.test.util.ReflectionTestUtils.setField(destino, "verificada", false);
        try {
            mvc.perform(post("/usuarios/crear").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"correo\":\"compat@example.invalid\"}"))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.estado").value("directo"));
            mvc.perform(post("/usuarios/crear").contentType(MediaType.APPLICATION_JSON).content(datos))
                    .andExpect(status().isCreated()).andExpect(jsonPath("$.token").isNotEmpty());
            mvc.perform(post("/usuarios/crear").contentType(MediaType.APPLICATION_JSON).content(datos))
                    .andExpect(status().isConflict());
            // La web publicada no envía aceptaDatos: crea la cuenta, pero sin evidencia de autorización.
            assertThat(registros.findByEmailAndLineaAndTipo("compat@example.invalid", "startiot", "cuenta")).isEmpty();
            String nuevo = datos.replace("compat@", "compat2@").replace("}", ",\"aceptaDatos\":%s}");
            mvc.perform(post("/usuarios/crear").contentType(MediaType.APPLICATION_JSON).content(nuevo.formatted("false")))
                    .andExpect(status().isBadRequest());
            mvc.perform(post("/usuarios/crear").contentType(MediaType.APPLICATION_JSON).content(nuevo.formatted("true")))
                    .andExpect(status().isCreated());
            assertThat(registros.findByEmailAndLineaAndTipo("compat2@example.invalid", "startiot", "cuenta")).isPresent();
        } finally {
            org.springframework.test.util.ReflectionTestUtils.setField(destino, "verificada", true);
        }
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired EnvioRepo envios;
    @Autowired OutboxRepo outbox;
    @Autowired com.StartIot.StartIot.envio.DropiSync dropiSync;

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
        // Tienda: nombre y precio editados en la tabla producto.
        jdbc.update("UPDATE producto SET nombre = 'GPS Renombrado QA', precio = 123456 WHERE slug = 'strt7'");
        mvc.perform(get("/api/tienda/productos/strt7")).andExpect(status().isOk())
                .andExpect(jsonPath("$.producto.nombre").value("GPS Renombrado QA"))
                .andExpect(jsonPath("$.producto.precio").value(123456))
                .andExpect(jsonPath("$.producto.instalacion").value("Lo conectas tú en segundos al encendedor."));
        // Start AI: el módulo editado en catalogo_ai cambia en el catálogo y en la cotización.
        String datos = jdbc.queryForObject("SELECT datos FROM catalogo_ai WHERE tipo = 'servicio' AND id_catalogo = 'ANG-02'", String.class);
        jdbc.update("UPDATE catalogo_ai SET datos = ? WHERE tipo = 'servicio' AND id_catalogo = 'ANG-02'",
                datos.replace("\"name\":\"Nucleus\"", "\"name\":\"Nucleus Pro\"").replace("\"price\":900000", "\"price\":950000"));
        mvc.perform(get("/api/catalogo/servicios")).andExpect(jsonPath("$.data[1].name").value("Nucleus Pro"));
        mvc.perform(post("/api/catalogo/cotizar").contentType(MediaType.APPLICATION_JSON).content("{\"items\":[{\"idCatalogo\":\"ANG-02\"}]}"))
                .andExpect(jsonPath("$.lineas[0].nombre").value("Nucleus Pro")).andExpect(jsonPath("$.implementacion").value(950000));
        // Se deja como estaba para las demás pruebas.
        jdbc.update("UPDATE catalogo_ai SET datos = ? WHERE tipo = 'servicio' AND id_catalogo = 'ANG-02'", datos);
        jdbc.update("UPDATE producto SET nombre = 'GPS CIGARRETE', precio = 224000 WHERE slug = 'strt7'");
    }

    @Test
    void elCrmCambiaProductosDeLaTiendaConSuToken() throws Exception {
        String cambio = "{\"productos\":[{\"slug\":\"strt6\",\"nombre\":\"OBD Protrack desde el CRM\",\"precio\":210000},{\"slug\":\"no-existe\",\"precio\":1}]}";
        mvc.perform(post("/internal/productos").contentType(MediaType.APPLICATION_JSON).content(cambio)).andExpect(status().isUnauthorized());
        mvc.perform(post("/internal/productos").header("X-Internal-Token", "otro").contentType(MediaType.APPLICATION_JSON).content(cambio))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/internal/productos").header("X-Internal-Token", "token-interno-de-prueba").contentType(MediaType.APPLICATION_JSON).content(cambio))
                .andExpect(status().isOk()).andExpect(jsonPath("$.actualizados").value(1)).andExpect(jsonPath("$.noEncontrados[0]").value("no-existe"));
        mvc.perform(get("/api/tienda/productos/strt6")).andExpect(jsonPath("$.producto.nombre").value("OBD Protrack desde el CRM"))
                .andExpect(jsonPath("$.producto.precio").value(210000));
        mvc.perform(get("/internal/productos").header("X-Internal-Token", "token-interno-de-prueba")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.slug == 'strt6')].nombre").value(org.hamcrest.Matchers.contains("OBD Protrack desde el CRM")));
        jdbc.update("UPDATE producto SET nombre = 'OBD 6F PROTRACK', precio = 217600 WHERE slug = 'strt6'");
    }

    @Test
    void compraCompletaConWebhookFirmado() throws Exception {
        mvc.perform(get("/api/tienda/productos")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(177));
        mvc.perform(get("/api/tienda/productos/STRT3")).andExpect(status().isOk())
                .andExpect(jsonPath("$.producto.precio").value(153051)).andExpect(jsonPath("$.producto.costo").doesNotExist());

        // El precio que manda el navegador se ignora.
        String body = """
                {"cliente":{"nombre":"Ana Pérez","email":"ana@example.com","telefono":"3001234567"},
                 "direccion":{"departamento":"Antioquia","ciudad":"Medellín","linea1":"Cra 1 # 2-3"},
                 "items":[{"slug":"STRT3","cantidad":2,"precio":1},{"slug":"STRT8","cantidad":1},{"slug":"strt10","cantidad":2}],
                 "aceptaTerminos":true}""";
        // Pagar exige sesión: sin cuenta, 401.
        mvc.perform(post("/api/pedidos").contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isUnauthorized());
        String cliente = token(mvc.perform(alta("{\"nombre\":\"Ana\",\"correo\":\"ana@example.com\",\"contrasena\":\"una-clave-larga\"}"))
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

        mvc.perform(post("/api/pedidos").header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON).content(body.replace("STRT3", "NOEXISTE")))
                .andExpect(status().isUnprocessableEntity());
        // Accesorio sin GPS: se rechaza (antes se podía quitar el GPS del carrito y pagar lo demás).
        mvc.perform(post("/api/pedidos").header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON)
                        .content(body.replace("\"slug\":\"STRT3\",\"cantidad\":2,\"precio\":1", "\"slug\":\"STRT8\",\"cantidad\":1")))
                .andExpect(status().isUnprocessableEntity()).andExpect(jsonPath("$.error").value(org.hamcrest.Matchers.containsString("GPS")));
        // Ya no se venden planes de rastreo (22 nov 2026).
        mvc.perform(post("/api/pedidos").header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON)
                        .content(body.replace("\"slug\":\"STRT8\",\"cantidad\":1", "\"slug\":\"plan-start-carro-3\",\"cantidad\":2")))
                .andExpect(status().isUnprocessableEntity());
        // Cada producto necesita lo que lo hace funcionar: el teleportero sin su fuente se rechaza.
        mvc.perform(post("/api/pedidos").header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON)
                        .content(body.replace("{\"slug\":\"STRT3\",\"cantidad\":2,\"precio\":1},{\"slug\":\"STRT8\",\"cantidad\":1},{\"slug\":\"strt10\",\"cantidad\":2}", "{\"slug\":\"strt201\",\"cantidad\":1}")))
                .andExpect(status().isUnprocessableEntity()).andExpect(jsonPath("$.error").value(org.hamcrest.Matchers.containsString("STRT202")));
        // Un kit de casa (control de acceso) no necesita GPS.
        mvc.perform(post("/api/pedidos").header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON)
                        .content(body.replace("{\"slug\":\"STRT3\",\"cantidad\":2,\"precio\":1},{\"slug\":\"STRT8\",\"cantidad\":1},{\"slug\":\"strt10\",\"cantidad\":2}", "{\"slug\":\"strt100\",\"cantidad\":1}")))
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
        String otra = "Bearer " + token(mvc.perform(alta("{\"nombre\":\"Beto\",\"correo\":\"beto@example.com\",\"contrasena\":\"otra-clave-larga\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
        mvc.perform(get("/api/pedidos/" + codigo).header("Authorization", otra)).andExpect(status().isNotFound());
        mvc.perform(post("/api/pedidos/" + codigo + "/pago").header("Authorization", otra)).andExpect(status().isNotFound());
        String admin = token(mvc.perform(post("/usuarios/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"correo\":\"admin@startiot.co\",\"contrasena\":\"clave-admin-de-prueba\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        mvc.perform(get("/api/admin/resumen").header("Authorization", "Bearer " + admin)).andExpect(status().isOk())
                .andExpect(jsonPath("$.ventas").value(352499)).andExpect(jsonPath("$.porDespachar").value(1));
        for (String vista : new String[]{"pedidos", "envios", "pagos", "productos", "gastos", "medios"}) {
            mvc.perform(get("/api/admin/" + vista).header("Authorization", "Bearer " + admin)).andExpect(status().isOk());
        }
        mvc.perform(get("/api/admin/pedidos").header("Authorization", "Bearer " + admin)).andExpect(jsonPath("$[?(@.codigo == '" + codigo + "')].items").value(org.hamcrest.Matchers.contains(5)));
        mvc.perform(put("/api/admin/pedidos/" + codigo + "/envio").header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"estado\":\"DESPACHADO\",\"transportadora\":\"Servientrega\",\"guia\":\"123\"}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/pedidos/" + codigo).header("Authorization", bearer)).andExpect(jsonPath("$.estado").value("DESPACHADO")).andExpect(jsonPath("$.guia").value("123"));
        // Alta de productos de seguridad electrónica desde el admin
        String nuevo = "{\"slug\":\"electroiman-280\",\"nombre\":\"Electroimán 280 kg\",\"categoria\":\"ACCESO\","
                + "\"activos\":\"casa,negocio\",\"precio\":189000,\"imagen\":\"https://res.cloudinary.com/x/e.png\"}";
        mvc.perform(post("/api/admin/productos").header("Authorization", bearer)
                .contentType(MediaType.APPLICATION_JSON).content(nuevo)).andExpect(status().isForbidden());
        mvc.perform(post("/api/admin/productos").header("Authorization", "Bearer " + admin)
                .contentType(MediaType.APPLICATION_JSON).content(nuevo)).andExpect(status().isCreated());
        mvc.perform(post("/api/admin/productos").header("Authorization", "Bearer " + admin)
                .contentType(MediaType.APPLICATION_JSON).content(nuevo)).andExpect(status().isConflict());
        mvc.perform(post("/api/admin/productos").header("Authorization", "Bearer " + admin)
                .contentType(MediaType.APPLICATION_JSON).content(nuevo.replace("ACCESO", "OTRA"))).andExpect(status().isBadRequest());
        mvc.perform(get("/api/tienda/productos/electroiman-280")).andExpect(status().isOk())
                .andExpect(jsonPath("$.producto.categoria").value("ACCESO"));
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
    }

    @Test
    void registrosDeOtrasLineasVanAlCrmUnaVez() throws Exception {
        String aw = "{\"linea\":\"agentwallet\",\"nombre\":\"Luis\",\"email\":\"Luis@Example.com\",\"aceptaDatos\":true}";
        for (String linea : java.util.List.of("agentwallet", "driveflow")) {
            String body = aw.replace("agentwallet", linea);
            String primera = mvc.perform(post("/api/registros").contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.nuevo").doesNotExist())
                    .andExpect(jsonPath("$.codigo").doesNotExist())
                    .andExpect(jsonPath("$.linea").value(linea))
                    .andReturn().getResponse().getContentAsString();
            var respuesta = mapper.readTree(primera);
            if (linea.equals("agentwallet")) {
                assertThat(respuesta.path("tipo").asText()).isEqualTo("referido");
                assertThat(respuesta.path("codigoReferido").asText()).isEqualTo("STARTIOT");
                assertThat(respuesta.path("url").asText()).isNotBlank();
            } else {
                assertThat(respuesta.path("tipo").asText()).isEqualTo("lista_espera");
                assertThat(respuesta.has("codigoReferido")).isFalse();
            }
            mvc.perform(post("/api/registros").contentType(MediaType.APPLICATION_JSON)
                            .content(body.replace("Luis@", "luis@")))
                    .andExpect(status().isOk())
                    .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.content().string(primera));
        }
        mvc.perform(post("/api/registros").contentType(MediaType.APPLICATION_JSON).content(aw.replace("true", "false")))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/registros").contentType(MediaType.APPLICATION_JSON).content(aw.replace("agentwallet", "otra")))
                .andExpect(status().isBadRequest());
        assertThat(outbox.findAll()).filteredOn(o -> o.getAccion().equals("registrarContacto") && o.getPayload().contains("luis@example.com")).hasSize(2);
    }

    @Test
    void leadsCuentasYKitsLleganAlCrmPorLaCola() throws Exception {
        // Lead de cotización: se acepta aunque el CRM no esté configurado y queda en la cola.
        mvc.perform(post("/api/leads").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"contacto\":\"Ana\",\"email\":\"ana@empresa.co\",\"aceptaDatos\":true,\"origenLead\":\"landing_saas\",\"apiKey\":\"x\",\"productos\":[{\"nombre\":\"NEXUS\",\"idCatalogo\":\"ANG-01\",\"precioUnitario\":1}]}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.success").value(true)).andExpect(jsonPath("$.id").exists());
        // Un valor distinto de true (false, texto, número) se rechaza y no se encola.
        for (String acepta : java.util.List.of(",\"aceptaDatos\":false", ",\"aceptaDatos\":\"true\"", ",\"aceptaDatos\":1"))
            mvc.perform(post("/api/leads").contentType(MediaType.APPLICATION_JSON)
                            .content("{\"contacto\":\"Sin\",\"email\":\"sin-permiso@empresa.co\"" + acepta + "}"))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.success").value(false));
        assertThat(outbox.findAll()).noneMatch(o -> o.getPayload().contains("sin-permiso@empresa.co"));
        // Transición: la web publicada no envía el campo y sus leads siguen entrando hasta activar la exigencia.
        String publicada = "{\"contacto\":\"Web\",\"email\":\"web-publicada@empresa.co\",\"origenLead\":\"landing_saas\"}";
        mvc.perform(post("/api/leads").contentType(MediaType.APPLICATION_JSON).content(publicada))
                .andExpect(status().isOk()).andExpect(jsonPath("$.success").value(true));
        var crm = org.springframework.test.util.AopTestUtils.getUltimateTargetObject(crmController);
        org.springframework.test.util.ReflectionTestUtils.setField(crm, "exigirAutorizacion", true);
        try {
            mvc.perform(post("/api/leads").contentType(MediaType.APPLICATION_JSON).content(publicada.replace("web-", "web2-")))
                    .andExpect(status().isBadRequest());
        } finally {
            org.springframework.test.util.ReflectionTestUtils.setField(crm, "exigirAutorizacion", false);
        }
        assertThat(outbox.findAll()).noneMatch(o -> o.getPayload().contains("web2-publicada@empresa.co"));
        mvc.perform(post("/api/leads").contentType(MediaType.APPLICATION_JSON).content("{\"contacto\":\"Ana\",\"email\":\"malo\",\"aceptaDatos\":true}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/leads").contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"ana@empresa.co\"}"))
                .andExpect(status().isBadRequest());
        var lead = outbox.findAll().stream().filter(o -> o.getAccion().equals("crearLead") && o.getPayload().contains("ana@empresa.co")).findFirst().orElseThrow();
        assertThat(lead.getPayload()).contains("NEXUS").contains("\"total\":1785000").doesNotContain("apiKey").contains("\"aceptaDatos\":true");
        // Cuenta nueva → contacto de Start IoT en el CRM.
        mvc.perform(alta("{\"nombre\":\"Rosa\",\"correo\":\"rosa@correo.co\",\"contrasena\":\"clave-segura-1\"}"))
                .andExpect(status().isCreated());
        assertThat(outbox.findAll()).anyMatch(o -> o.getPayload().contains("rosa@correo.co") && o.getPayload().contains("\"cuenta\""));
        // Kit con correo y autorización → CRM; con correo sin autorización, el correo se descarta.
        String kit = "{\"linea\":\"startiot\",\"activo\":\"carro\",\"email\":\"%s\",%s\"items\":[{\"slug\":\"d1732621\",\"cantidad\":1}]}";
        mvc.perform(post("/api/kits").contentType(MediaType.APPLICATION_JSON).content(kit.formatted("kit@correo.co", "\"aceptaDatos\":true,")))
                .andExpect(status().isCreated());
        assertThat(outbox.findAll()).anyMatch(o -> o.getPayload().contains("kit@correo.co") && o.getPayload().contains("\"kit\""));
        mvc.perform(post("/api/kits").contentType(MediaType.APPLICATION_JSON).content(kit.formatted("kit-sin@correo.co", "")))
                .andExpect(status().isCreated());
        assertThat(outbox.findAll()).noneMatch(o -> o.getPayload().contains("kit-sin@correo.co"));
        assertThat(db.queryForObject("SELECT COUNT(*) FROM kit_configurado WHERE email = 'kit-sin@correo.co'", Long.class)).isZero();
    }

    @Test
    void catalogoDropiYSincronizacion() throws Exception {
        // V9: los favoritos de Dropi se venden con su precio sugerido; los de juguetes van en MAS.
        mvc.perform(get("/api/tienda/productos/d1732621")).andExpect(status().isOk())
                .andExpect(jsonPath("$.producto.categoria").value("GPS")).andExpect(jsonPath("$.producto.precio").value(30000));
        mvc.perform(get("/api/tienda/productos/d571076")).andExpect(jsonPath("$.producto.categoria").value("MAS"));
        // Sincronización: actualiza precio, stock e imagen; si se agota, se despublica.
        JsonNode p = mapper.readTree("""
                {"id":1732621,"name":"MINI RASTREADOR GPS","type":"SIMPLE","sale_price":"15600.00","suggested_price":"32000.00","active":true,
                 "gallery":[{"urlS3":"colombia/products/1/a.jpg","main":false},{"urlS3":"colombia/products/1/b.jpg","main":true}],
                 "warehouse_product":[{"stock":10,"warehouse":{"city":{"name":"BOGOTA"}}},{"stock":5}]}""");
        var pr = dropiSync.aplicar(p);
        assertThat(pr.getPrecio()).isEqualByComparingTo("32000");
        assertThat(pr.getImagen()).isEqualTo("https://d39ru7awumhhs2.cloudfront.net/colombia/products/1/b.jpg");
        assertThat(pr.getSpecs()).isEqualTo("Despacho desde Bogota,Stock 15");
        assertThat(pr.isPublicado()).isTrue();
        ((com.fasterxml.jackson.databind.node.ObjectNode) p).putArray("warehouse_product");
        ((com.fasterxml.jackson.databind.node.ObjectNode) p).put("stock", 0);
        assertThat(dropiSync.aplicar(p).isPublicado()).isFalse();
        // Favorito nuevo: entra sin publicar para que el admin lo clasifique.
        var nuevo = dropiSync.aplicar(mapper.readTree("{\"id\":999,\"name\":\"Nuevo\",\"sale_price\":\"1000\",\"suggested_price\":\"2000\",\"stock\":3}"));
        assertThat(nuevo.isPublicado()).isFalse();
        assertThat(nuevo.getSlug()).isEqualTo("d999");
        // La respuesta de Dropi por id puede traer el producto en objects (objeto o lista), en data o suelto.
        for (String r : new String[]{"{\"isSuccess\":true,\"objects\":{\"id\":7,\"name\":\"X\"}}", "{\"objects\":[{\"id\":7}]}",
                "{\"data\":{\"id\":7}}", "{\"id\":7}"}) {
            assertThat(com.StartIot.StartIot.envio.DropiSync.producto(mapper.readTree(r)).path("id").asInt()).isEqualTo(7);
        }
        assertThat(com.StartIot.StartIot.envio.DropiSync.producto(mapper.readTree("{\"isSuccess\":false,\"message\":\"no\"}"))).isNull();
        assertThat(dropiSync.configurado()).isFalse();
        assertThat(dropiSync.sincronizar()).isZero();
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
