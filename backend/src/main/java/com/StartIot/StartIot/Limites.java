package com.StartIot.StartIot;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

/**
 * Topes por clave (visitante, correo) en una ventana, sobre la tabla alta_envio. Las claves se guardan como huella.
 * ponytail: contar y anotar no van en una transacción; dos peticiones simultáneas pueden pasar el tope por una.
 */
@Component
public class Limites {

    private final JdbcTemplate db;
    private final int ventana;

    public Limites(JdbcTemplate db, @Value("${alta.ventana-segundos:900}") int ventana) {
        this.db = db;
        this.ventana = ventana;
    }

    public boolean agotado(String clave, int max) {
        db.update("DELETE FROM alta_envio WHERE vence <= CURRENT_TIMESTAMP");
        return db.queryForObject("SELECT COUNT(*) FROM alta_envio WHERE origen = ?", Long.class, huella(clave)) >= max;
    }

    public void anotar(String clave) {
        db.update("INSERT INTO alta_envio (destino, origen, vence) VALUES ('limite', ?, CURRENT_TIMESTAMP + INTERVAL '1' SECOND * CAST(? AS INTEGER))",
                huella(clave), ventana);
    }

    /** Anota un uso si queda cupo. */
    public boolean usar(String clave, int max) {
        if (agotado(clave, max)) return false;
        anotar(clave);
        return true;
    }

    private static String huella(String clave) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(("limite:" + clave).getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
