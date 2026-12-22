package com.StartIot.StartIot;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** CorreoResend contra un Resend falso en localhost. Ninguna clave ni correo real: todo se genera aquí. */
@SpringBootTest(properties = {
        "alta.verificada=true", "correo.proveedor=resend", "correo.timeout-ms=400",
        "spring.datasource.url=${test.jdbc:jdbc:h2:mem:resend;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH}",
        "wompi.public-key=pub_test_x", "wompi.integrity-secret=test_integrity_x", "wompi.events-secret=test_events_x",
        "app.admin.email=" + CorreoResendTest.ADMIN, "app.admin.password=clave-admin-de-prueba", "app.tick-ms=3600000"})
@AutoConfigureMockMvc
@ExtendWith(OutputCaptureExtension.class)
class CorreoResendTest {

    static final String ADMIN = "admin-resend@example.invalid";
    static final String CLAVE = "re_falsa_" + UUID.randomUUID().toString().replace("-", "");
    /** Respuestas en orden; 0 = no responder antes del tiempo agotado. Vacío = 200. */
    static final ConcurrentLinkedQueue<Integer> guion = new ConcurrentLinkedQueue<>();
    static final List<Map<String, String>> pedidos = new CopyOnWriteArrayList<>();
    static final HttpServer resend;

    static {
        try {
            resend = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        } catch (java.io.IOException e) {
            throw new IllegalStateException(e);
        }
        resend.setExecutor(Executors.newCachedThreadPool());
        resend.createContext("/emails", ex -> {
            pedidos.add(Map.of("auth", String.valueOf(ex.getRequestHeaders().getFirst("Authorization")),
                    "clave", String.valueOf(ex.getRequestHeaders().getFirst("Idempotency-Key")),
                    "cuerpo", new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8)));
            Integer estado = guion.poll();
            if (estado == null) estado = 200;
            if (estado == 0) {
                try { Thread.sleep(1500); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                estado = 200;
            }
            if (estado == 429) ex.getResponseHeaders().add("Retry-After", "1");
            // Como Resend, el mensaje de error puede citar el destinatario: no debe llegar a los registros.
            String correo = pedidos.get(pedidos.size() - 1).get("cuerpo");
            byte[] salida = (estado == 200 ? "{\"id\":\"" + UUID.randomUUID() + "\"}"
                    : "{\"name\":\"validation_error\",\"message\":" + new ObjectMapper().writeValueAsString(correo) + "}")
                    .getBytes(StandardCharsets.UTF_8);
            ex.sendResponseHeaders(estado, salida.length);
            ex.getResponseBody().write(salida);
            ex.close();
        });
        resend.start();
    }

    @DynamicPropertySource
    static void propiedades(DynamicPropertyRegistry r) {
        r.add("correo.resend.url", () -> "http://127.0.0.1:" + resend.getAddress().getPort() + "/");
        r.add("correo.resend.clave", () -> CLAVE);
    }

    @AfterAll
    static void apagar() {
        resend.stop(0);
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired JdbcTemplate db;
    String correo;

    @BeforeEach
    void limpiar() {
        guion.clear();
        pedidos.clear();
        db.update("DELETE FROM alta_envio");
        db.update("DELETE FROM alta_correo");
        db.update("DELETE FROM alta_cupo");
        correo = "resend-" + UUID.randomUUID() + "@example.invalid";
    }

    private ResultActions solicitar() throws Exception {
        return mvc.perform(post("/usuarios/crear").contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsString(Map.of("correo", correo, "aceptaDatos", true))));
    }

    private static String respuesta(ResultActions r) throws Exception {
        var res = r.andReturn().getResponse();
        return res.getStatus() + " " + res.getContentAsString(StandardCharsets.UTF_8);
    }

    private void fallo(ResultActions r) throws Exception {
        r.andExpect(status().isServiceUnavailable()).andExpect(jsonPath("$.error").value("No se pudo enviar el código. Intenta más tarde."));
        assertThat(db.queryForObject("SELECT COUNT(*) FROM alta_correo", Long.class)).isZero();
        // La reserva por correo y visitante sí queda contada: un proveedor caído no invita a insistir.
        assertThat(db.queryForObject("SELECT COALESCE(SUM(enviados), 0) FROM alta_cupo", Long.class)).isZero();
    }

    private String codigo(int i) throws Exception {
        String texto = mapper.readTree(pedidos.get(i).get("cuerpo")).get("text").asText();
        return texto.split("\n")[2];
    }

    private void unSoloCodigoValido() throws Exception {
        String codigo = codigo(0);
        for (var p : pedidos) assertThat(p).isEqualTo(pedidos.get(0));  // misma clave y mismo código en el reintento
        assertThat(db.queryForObject("SELECT COUNT(*) FROM alta_correo", Long.class)).isEqualTo(1);
        assertThat(db.queryForObject("SELECT SUM(enviados) FROM alta_cupo", Long.class)).isEqualTo(1);
        mvc.perform(post("/usuarios/verificar").contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("correo", correo, "codigo", codigo))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.permiso").exists());
    }

    @AfterEach
    void registrosLimpios(CapturedOutput salida) throws Exception {
        // Única excepción previa: el arranque anuncia el correo del administrador configurado.
        String registros = salida.getAll().replace("Usuario administrador listo: " + ADMIN, "");
        assertThat(registros).doesNotContain(CLAVE).doesNotContain("@example.invalid");
        for (int i = 0; i < pedidos.size(); i++) assertThat(registros).doesNotContain(codigo(i));
    }

    @Test
    void exito() throws Exception {
        solicitar().andExpect(status().isAccepted());
        assertThat(pedidos).hasSize(1);
        assertThat(pedidos.get(0).get("auth")).isEqualTo("Bearer " + CLAVE);
        JsonNode cuerpo = mapper.readTree(pedidos.get(0).get("cuerpo"));
        assertThat(cuerpo.get("from").asText()).isEqualTo("Start IoT <no-reply@startaisoft.com>");
        assertThat(cuerpo.get("to").get(0).asText()).isEqualTo(correo);
        assertThat(pedidos.get(0).get("clave")).startsWith("alta/").doesNotContain(codigo(0));
        unSoloCodigoValido();
    }

    @Test
    void error4xxNoReintentaYNoDejaCodigo() throws Exception {
        guion.add(422);
        fallo(solicitar());
        assertThat(pedidos).hasSize(1);
        guion.add(401);
        fallo(solicitar());
        assertThat(pedidos).hasSize(2);
    }

    @Test
    void error5xxReintentaUnaVezConElMismoCodigo() throws Exception {
        guion.add(500);
        solicitar().andExpect(status().isAccepted());
        assertThat(pedidos).hasSize(2);
        unSoloCodigoValido();
    }

    @Test
    void error5xxDosVeces() throws Exception {
        guion.add(502);
        guion.add(503);
        fallo(solicitar());
        assertThat(pedidos).hasSize(2);
    }

    @Test
    void limiteDePeticiones429() throws Exception {
        guion.add(429);
        long inicio = System.nanoTime();
        solicitar().andExpect(status().isAccepted());
        assertThat(System.nanoTime() - inicio).isGreaterThanOrEqualTo(900_000_000L);  // respetó Retry-After
        assertThat(pedidos).hasSize(2);
        unSoloCodigoValido();
    }

    @Test
    void limite429DosVeces() throws Exception {
        guion.add(429);
        guion.add(429);
        fallo(solicitar());
        assertThat(pedidos).hasSize(2);
    }

    @Test
    void tiempoAgotadoReintentaSinDuplicar() throws Exception {
        guion.add(0);
        solicitar().andExpect(status().isAccepted());
        assertThat(pedidos).hasSize(2);
        unSoloCodigoValido();
    }

    @Test
    void tiempoAgotadoDosVeces() throws Exception {
        guion.add(0);
        guion.add(0);
        fallo(solicitar());
        assertThat(pedidos).hasSize(2);
    }

    @Test
    void cupoDiarioYMensualSinLlamarAResend() throws Exception {
        LocalDate hoy = LocalDate.now(ZoneOffset.UTC);
        db.update("INSERT INTO alta_cupo (dia, enviados) VALUES (?, 100)", hoy);
        String nuevo = respuesta(solicitar());
        // Con el correo de una cuenta existente la respuesta es idéntica: no revela si existe.
        correo = ADMIN;
        assertThat(respuesta(solicitar())).isEqualTo(nuevo);
        db.update("DELETE FROM alta_cupo");
        db.update("INSERT INTO alta_cupo (dia, enviados) VALUES (?, 3000)", hoy.withDayOfMonth(1));
        assertThat(respuesta(solicitar())).isEqualTo(nuevo);
        solicitar().andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.error").value("No se pudo enviar el código. Intenta más tarde."));
        assertThat(pedidos).isEmpty();
        // El mes anterior no cuenta y se purga.
        db.update("DELETE FROM alta_cupo");
        db.update("INSERT INTO alta_cupo (dia, enviados) VALUES (?, 3000)", hoy.withDayOfMonth(1).minusDays(1));
        solicitar().andExpect(status().isAccepted());
        assertThat(db.queryForObject("SELECT COUNT(*) FROM alta_cupo", Long.class)).isEqualTo(1);
    }
}
