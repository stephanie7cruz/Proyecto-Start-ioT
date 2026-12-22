package revision;

import com.StartIot.StartIot.StartIotApplication;
import com.StartIot.StartIot.controller.CorreoAlta;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletRequestWrapper;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.SpringApplication;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Servidor de revisión aislada: la aplicación real sobre Tomcat, con base en memoria y correo simulado.
 * Vive en src/test, así que nunca entra en el jar desplegable, y fuera del paquete que escanea la aplicación.
 * Lo arranca ops/e2e_revision.py. Los argumentos fijos ganan a cualquier variable de entorno.
 */
@RestController
@RequestMapping("/internal/e2e")
public class RevisionE2E implements CorreoAlta {

    private final Map<String, List<String>> buzon = new ConcurrentHashMap<>();
    private final Set<String> fallados = ConcurrentHashMap.newKeySet();
    private final JdbcTemplate db;
    private final String token;
    private final com.StartIot.StartIot.Origen origen;

    public RevisionE2E(JdbcTemplate db, com.StartIot.StartIot.Origen origen, @Value("${app.internal-token}") String token) {
        this.origen = origen;
        if (token.length() < 32) throw new IllegalStateException("INTERNAL_TOKEN debe ser aleatorio");
        this.db = db;
        this.token = token;
    }

    /** "falla-*" rechaza la primera entrega, para probar el error y el reintento. */
    @Override
    public void entregar(String correo, String codigo) {
        if (!correo.endsWith("@example.invalid")) throw new IllegalArgumentException("Solo datos sintéticos");
        if (correo.startsWith("falla-") && fallados.add(correo))
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        buzon.computeIfAbsent(correo, c -> Collections.synchronizedList(new ArrayList<>())).add(codigo);
    }

    private void autorizar(String recibido) {
        if (!token.equals(recibido)) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
    }

    @GetMapping("/buzon")
    public List<String> buzon(@RequestHeader(value = "X-Internal-Token", required = false) String t, @RequestParam String correo) {
        autorizar(t);
        return buzon.getOrDefault(correo, List.of());
    }

    /** Adelanta el vencimiento en lugar de esperar los 10 minutos. */
    @PostMapping("/vencer")
    public int vencer(@RequestHeader(value = "X-Internal-Token", required = false) String t) {
        autorizar(t);
        return db.update("UPDATE alta_correo SET vence = CURRENT_TIMESTAMP - INTERVAL '1' SECOND");
    }

    /** Las líneas de X-Forwarded-For tal como llegan y el visitante que cuenta el límite. */
    @GetMapping("/origen")
    public Map<String, Object> origen(@RequestHeader(value = "X-Internal-Token", required = false) String t, HttpServletRequest req) {
        autorizar(t);
        ServletRequest par = req;
        while (par instanceof ServletRequestWrapper w) par = w.getRequest();
        return Map.of("lineas", Collections.list(((HttpServletRequest) par).getHeaders("X-Forwarded-For")), "origen", origen.de(req));
    }

    @GetMapping("/estado")
    public Map<String, Object> estado(@RequestHeader(value = "X-Internal-Token", required = false) String t, HttpServletRequest req) {
        autorizar(t);
        ServletRequest par = req;
        while (par instanceof ServletRequestWrapper w) par = w.getRequest();
        return Map.of("par", par.getRemoteAddr(),
                "autorizadas", db.queryForObject("SELECT COUNT(*) FROM registro_linea WHERE linea = 'startiot' AND tipo = 'cuenta'", Integer.class),
                "base", db.execute((java.sql.Connection c) -> c.getMetaData().getURL()),
                "migracion", db.queryForObject("SELECT MAX(CAST(version AS INTEGER)) FROM flyway_schema_history", Integer.class),
                "usuarios", db.queryForObject("SELECT COUNT(*) FROM usuario", Integer.class),
                "registros", db.queryForObject("SELECT COUNT(*) FROM registro_linea", Integer.class),
                "outbox", db.queryForObject("SELECT COUNT(*) FROM crm_outbox", Integer.class),
                "enviados", db.queryForObject("SELECT COUNT(*) FROM crm_outbox WHERE intentos > 0", Integer.class),
                "origenes", db.queryForObject("SELECT COUNT(DISTINCT origen) FROM alta_envio", Integer.class));
    }

    public static void main(String[] args) {
        SpringApplication.run(new Class<?>[]{StartIotApplication.class, RevisionE2E.class}, new String[]{
                "--spring.datasource.url=jdbc:h2:mem:revision;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH;DB_CLOSE_DELAY=-1",
                "--spring.datasource.username=sa", "--spring.datasource.password=",
                "--crm.url=", "--crm.api-key=", "--dropi.token=", "--dropi.base-url=",
                "--wompi.public-key=", "--wompi.integrity-secret=", "--wompi.events-secret=",
                "--app.admin.email=", "--app.admin.password="});
    }
}
