package com.StartIot.StartIot;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Map;
import java.util.TreeMap;

/**
 * Topes por clave (visitante, correo) en una ventana, sobre la tabla alta_envio. Las claves se guardan como huella.
 * Contar y anotar van en una transacción corta con las filas de alta_mutex bloqueadas: con peticiones simultáneas
 * pasan exactamente las del tope.
 */
@Component
public class Limites {

    private final JdbcTemplate db;
    private final TransactionTemplate tx;
    private final int ventana;

    public Limites(JdbcTemplate db, TransactionTemplate tx, @Value("${alta.ventana-segundos:900}") int ventana) {
        this.db = db;
        this.tx = tx;
        this.ventana = ventana;
    }

    /** Anota un uso en cada clave si ninguna llegó a su tope; si alguna llegó, no anota nada. */
    public boolean usar(Map<String, Integer> topes) {
        Map<String, Integer> porHuella = new TreeMap<>();
        topes.forEach((clave, max) -> porHuella.put(huella(clave), max));
        return Boolean.TRUE.equals(tx.execute(s -> {
            // Mismo orden que el alta (ids ascendentes) para no interbloquearse con ella.
            porHuella.keySet().stream().mapToInt(h -> Integer.parseInt(h.substring(0, 2), 16) % 64).distinct().sorted()
                    .forEach(id -> db.queryForObject("SELECT id FROM alta_mutex WHERE id = ? FOR UPDATE", Integer.class, id));
            db.update("DELETE FROM alta_envio WHERE vence <= CURRENT_TIMESTAMP");
            for (var t : porHuella.entrySet())
                if (db.queryForObject("SELECT COUNT(*) FROM alta_envio WHERE origen = ?", Long.class, t.getKey()) >= t.getValue())
                    return false;
            porHuella.keySet().forEach(h -> db.update(
                    "INSERT INTO alta_envio (destino, origen, vence) VALUES ('limite', ?, CURRENT_TIMESTAMP + INTERVAL '1' SECOND * CAST(? AS INTEGER))",
                    h, ventana));
            return true;
        }));
    }

    public boolean usar(String clave, int max) {
        return usar(Map.of(clave, max));
    }

    /** Borra los usos de una clave (p. ej. los intentos de un correo tras entrar con la clave correcta). */
    public void olvidar(String clave) {
        db.update("DELETE FROM alta_envio WHERE origen = ?", huella(clave));
    }

    private static String huella(String clave) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(("limite:" + clave).getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
