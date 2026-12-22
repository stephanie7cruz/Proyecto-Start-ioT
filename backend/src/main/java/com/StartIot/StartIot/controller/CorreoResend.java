package com.StartIot.StartIot.controller;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;

/**
 * Entrega el código del alta con la API HTTP de Resend. Solo existe con correo.proveedor=resend; sin él no hay
 * envío real (el alta anterior no lo usa y el alta verificada responde 503).
 * Nunca registra el correo, el código, la clave ni el cuerpo de la respuesta.
 */
@Component
@ConditionalOnProperty(name = "correo.proveedor", havingValue = "resend")
public class CorreoResend implements CorreoAlta {

    private static final Logger log = LoggerFactory.getLogger(CorreoResend.class);
    static final String NO_ENVIADO = "No se pudo enviar el código. Intenta más tarde.";

    private final JdbcTemplate db;
    private final TransactionTemplate tx;
    private final ObjectMapper mapper;
    private final HttpClient http;
    private final URI url;
    private final String clave;
    private final String remitente;
    private final Duration espera;
    private final int limiteDia;
    private final int limiteMes;

    public CorreoResend(JdbcTemplate db, TransactionTemplate tx, ObjectMapper mapper,
                        @Value("${correo.resend.clave:}") String clave,
                        @Value("${correo.resend.url:https://api.resend.com}") String base,
                        @Value("${correo.remitente:Start IoT <no-reply@startaisoft.com>}") String remitente,
                        @Value("${correo.timeout-ms:5000}") long esperaMs,
                        @Value("${correo.limite-dia:100}") int limiteDia,
                        @Value("${correo.limite-mes:3000}") int limiteMes) {
        if (clave.isBlank()) throw new IllegalStateException("correo.proveedor=resend exige RESEND_API_KEY");
        this.db = db;
        this.tx = tx;
        this.mapper = mapper;
        this.clave = clave.trim();
        this.url = URI.create(base.replaceAll("/+$", "") + "/emails");
        this.remitente = remitente;
        this.espera = Duration.ofMillis(esperaMs);
        this.limiteDia = limiteDia;
        this.limiteMes = limiteMes;
        this.http = HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).connectTimeout(espera).build();
    }

    @Override
    public void entregar(String correo, String codigo) {
        LocalDate hoy = LocalDate.now(ZoneOffset.UTC);
        tx.executeWithoutResult(s -> reservarCupo(hoy));
        HttpRequest pedido = HttpRequest.newBuilder(url).timeout(espera)
                .header("Authorization", "Bearer " + clave)
                .header("Content-Type", "application/json")
                // Misma clave en el reintento: Resend no duplica el correo durante 24 h.
                .header("Idempotency-Key", "alta/" + sha256(correo + ":" + codigo))
                .POST(HttpRequest.BodyPublishers.ofString(cuerpo(correo, codigo))).build();
        for (int intento = 1; intento <= 2; intento++) {
            long pausa = 300;
            try {
                HttpResponse<String> r = http.send(pedido, HttpResponse.BodyHandlers.ofString());
                int estado = r.statusCode();
                if (estado / 100 == 2) {
                    if (intento > 1) log.info("Resend aceptó el envío en el intento {}", intento);
                    return;
                }
                log.warn("Resend respondió {} ({}) en el intento {}", estado, tipo(r.body()), intento);
                if (estado != 429 && estado < 500) break;  // 4xx: repetir daría lo mismo
                if (estado == 429)
                    pausa = Math.min(2000, 1000 * r.headers().firstValueAsLong("Retry-After").orElse(1));
            } catch (HttpTimeoutException e) {
                log.warn("Resend no respondió a tiempo en el intento {}", intento);
            } catch (IOException e) {
                log.warn("Resend inalcanzable en el intento {} ({})", intento, e.getClass().getSimpleName());
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                break;
            }
            if (intento == 1 && !pausar(pausa)) break;
        }
        // No salió: se devuelve el cupo (el alta retira el código).
        db.update("UPDATE alta_cupo SET enviados = enviados - 1 WHERE dia = ? AND enviados > 0", hoy);
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, NO_ENVIADO);
    }

    /**
     * Cupo del plan gratuito (UTC, como lo cuenta Resend). Va en la base para que cuente entre instancias.
     * Al superarlo responde igual para cualquier correo, exista la cuenta o no.
     * Transacción corta, antes de llamar a Resend: no se retiene el bloqueo durante la petición HTTP.
     */
    private void reservarCupo(LocalDate hoy) {
        LocalDate mes = hoy.withDayOfMonth(1);
        db.queryForObject("SELECT id FROM alta_mutex WHERE id = 64 FOR UPDATE", Integer.class);
        db.update("DELETE FROM alta_cupo WHERE dia < ?", mes);
        Integer dia = db.query("SELECT enviados FROM alta_cupo WHERE dia = ?", rs -> rs.next() ? rs.getInt(1) : 0, hoy);
        Long total = db.queryForObject("SELECT COALESCE(SUM(enviados), 0) FROM alta_cupo WHERE dia >= ?", Long.class, mes);
        if (dia >= limiteDia || total >= limiteMes) {
            log.warn("Cupo de correo agotado: {} hoy de {}, {} este mes de {}", dia, limiteDia, total, limiteMes);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, NO_ENVIADO);
        }
        if (db.update("UPDATE alta_cupo SET enviados = enviados + 1 WHERE dia = ?", hoy) == 0)
            db.update("INSERT INTO alta_cupo (dia, enviados) VALUES (?, 1)", hoy);
    }

    private String cuerpo(String correo, String codigo) {
        String texto = "Tu código para crear la cuenta en Start IoT es:\n\n" + codigo
                + "\n\nVence en 10 minutos. Si no lo pediste, ignora este mensaje.";
        try {
            return mapper.writeValueAsString(Map.of("from", remitente, "to", List.of(correo),
                    "subject", "Tu código de Start IoT", "text", texto));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("JSON del correo");
        }
    }

    /** Solo el nombre del error de Resend (p. ej. validation_error); nunca su mensaje, que puede citar el correo. */
    private String tipo(String cuerpo) {
        try {
            String nombre = mapper.readTree(cuerpo).path("name").asText("");
            return nombre.matches("[a-z_]{1,40}") ? nombre : "sin tipo";
        } catch (IOException | RuntimeException e) {
            return "sin tipo";
        }
    }

    private static boolean pausar(long ms) {
        try {
            Thread.sleep(ms);
            return true;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        }
    }

    private static String sha256(String valor) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(valor.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
