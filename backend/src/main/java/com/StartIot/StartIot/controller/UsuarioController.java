package com.StartIot.StartIot.controller;

import com.StartIot.StartIot.JwtUtil;
import com.StartIot.StartIot.Origen;
import com.StartIot.StartIot.crm.Outbox;
import com.StartIot.StartIot.model.Tienda.RegistroLinea;
import com.StartIot.StartIot.model.Usuario;
import com.StartIot.StartIot.repository.IusuarioRepository;
import com.StartIot.StartIot.repository.Repos.RegistroRepo;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.security.SecureRandom;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.Base64;
import java.util.Locale;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import com.StartIot.StartIot.Limites;

/** Registro (siempre rol CLIENTE) y login. El admin se crea al arrancar desde ADMIN_EMAIL / ADMIN_PASSWORD. */
@RestController
@RequestMapping("/usuarios")
public class UsuarioController implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(UsuarioController.class);

    private final IusuarioRepository usuarios;
    private final PasswordEncoder encoder;
    private final JwtUtil jwt;
    private final String adminEmail;
    private final String adminPassword;
    private final Outbox outbox;

    @Value("${alta.max-correo:5}") private int maxCorreo;
    @Value("${alta.max-origen:30}") private int maxOrigen;
    @Value("${alta.ventana-segundos:900}") private int ventana;
    @Value("${login.max-correo:10}") private int maxLoginCorreo;
    @Value("${login.max-origen:30}") private int maxLoginOrigen;

    @Value("${alta.verificada:false}") private boolean verificada;
    @org.springframework.beans.factory.annotation.Autowired private jakarta.validation.Validator validator;
    private final SecureRandom random = new SecureRandom();
    private final JdbcTemplate db;
    private final ObjectProvider<CorreoAlta> entrega;
    private final Origen origen;
    private final RegistroRepo registros;
    private final TransactionTemplate tx;
    private final Limites limites;
    /** Hash con el que se compara cuando el correo no existe: el login tarda lo mismo exista o no. */
    private final String ficticio;

    public UsuarioController(JdbcTemplate db, ObjectProvider<CorreoAlta> entrega, Origen origen, RegistroRepo registros,
                             TransactionTemplate tx, Limites limites,
                             IusuarioRepository usuarios, PasswordEncoder encoder, JwtUtil jwt, Outbox outbox,
                             @Value("${app.admin.email:}") String adminEmail,
                             @Value("${app.admin.password:}") String adminPassword) {
        this.db = db;
        this.entrega = entrega;
        this.origen = origen;
        this.registros = registros;
        this.tx = tx;
        this.limites = limites;
        this.ficticio = encoder.encode(java.util.UUID.randomUUID().toString());
        this.usuarios = usuarios;
        this.encoder = encoder;
        this.jwt = jwt;
        this.outbox = outbox;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
    }

    public record RegistroIn(@NotBlank @Size(max = 64) String permiso,
                             @NotBlank @Size(max = 120) String nombre, @Size(max = 120) String apellido,
                             @NotBlank @Email @Size(max = 190) String correo,
                             @NotBlank @Size(min = 10, max = 72) String contrasena, @Size(max = 40) String telefono,
                             Boolean aceptaDatos) {}

    public record LoginIn(@NotBlank String correo, @NotBlank String contrasena) {}

    public record Solicitud(@NotBlank @Email @Size(max = 190) String correo,
                            String nombre, String apellido, String contrasena, String telefono,
                            Boolean aceptaDatos) {}
    public record Verificacion(@NotBlank @Email @Size(max = 190) String correo,
                               @NotBlank @Size(max = 64) String codigo) {}

    /**
     * El alta verificada exige la autorización. En la anterior solo se rechaza la negativa expresa: la web ya publicada
     * no envía el campo y dejaría de crear cuentas; esas altas quedan sin fila de autorización.
     */
    private void exigirAutorizacion(Boolean acepta) {
        if (verificada ? !Boolean.TRUE.equals(acepta) : Boolean.FALSE.equals(acepta))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Debes autorizar el tratamiento de datos");
    }

    private static String normalizar(String correo) {
        return correo.trim().toLowerCase(Locale.ROOT);
    }

    private static String huella(String paso, String correo, String valor) {
        try {
            byte[] datos = (paso + ":" + valor + ":" + correo).getBytes(StandardCharsets.UTF_8);
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(datos));
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private void bloquear(String... claves) {
        // Orden común para evitar interbloqueos entre IP y correo.
        java.util.Arrays.stream(claves).mapToInt(k -> Integer.parseInt(k.substring(0, 2), 16) % 64)
                .distinct().sorted().forEach(id ->
                    db.queryForObject("SELECT id FROM alta_mutex WHERE id = ? FOR UPDATE", Integer.class, id));
    }

    private static String destino(String correo) {
        return huella("destino", correo, "");
    }

    /** Código y permiso van en filas distintas: pedir otro código no anula el permiso ya verificado. */
    private static String destino(String paso, String correo) {
        return "correo".equals(paso) ? destino(correo) : huella("destino", correo, paso);
    }

    private boolean reservar(String destino, String origen) {
        bloquear(destino, origen);
        db.update("DELETE FROM alta_envio WHERE vence <= CURRENT_TIMESTAMP");
        if (ventana <= 0 || db.queryForObject("SELECT COUNT(*) FROM alta_envio WHERE destino = ?", Long.class, destino) >= maxCorreo
                || db.queryForObject("SELECT COUNT(*) FROM alta_envio WHERE origen = ?", Long.class, origen) >= maxOrigen)
            return false;
        db.update("INSERT INTO alta_envio (destino, origen, vence) VALUES (?, ?, CURRENT_TIMESTAMP + INTERVAL '1' SECOND * CAST(? AS INTEGER))",
                destino, origen, ventana);
        return true;
    }

    private String emitir(String paso, String correo) {
        byte[] bytes = new byte[18];
        random.nextBytes(bytes);
        String valor = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        db.update("DELETE FROM alta_correo WHERE destino = ? OR vence <= CURRENT_TIMESTAMP", destino(paso, correo));
        db.update("INSERT INTO alta_correo (destino, huella, vence) VALUES (?, ?, CURRENT_TIMESTAMP + INTERVAL '10' MINUTE)",
                destino(paso, correo), huella(paso, correo, valor));
        return valor;
    }

    private void consumir(String paso, String correo, String valor) {
        bloquear(destino(correo));  // el mismo bloqueo para código y permiso
        int filas = db.update("DELETE FROM alta_correo WHERE huella = ? AND vence > CURRENT_TIMESTAMP",
                huella(paso, correo, valor));
        if (filas != 1) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Verificación inválida o vencida");
    }

    /** Sin @Transactional: la entrega va después del commit, sin bloqueos ni conexión ocupada mientras responde el proveedor. */
    @PostMapping("/crear")
    public ResponseEntity<Map<String, String>> crear(@Valid @RequestBody Solicitud in, jakarta.servlet.http.HttpServletRequest request) {
        exigirAutorizacion(in.aceptaDatos());
        if (!verificada) {
            if (in.nombre() == null && in.contrasena() == null)
                return ResponseEntity.ok(Map.of("estado", "directo"));
            RegistroIn datos = new RegistroIn("directo", in.nombre(), in.apellido(), in.correo(), in.contrasena(), in.telefono(), in.aceptaDatos());
            if (!validator.validate(datos).isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            return tx.execute(s -> guardar(datos, normalizar(in.correo())));
        }
        CorreoAlta canal = entrega.getIfAvailable();
        if (canal == null) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        String correo = normalizar(in.correo());
        String visitante = huella("origen", origen.de(request), "");
        String codigo = tx.execute(s -> reservar(destino(correo), visitante) ? emitir("correo", correo) : null);
        if (codigo != null) {
            try {
                canal.entregar(correo, codigo);
            } catch (RuntimeException e) {
                // El código no llegó: se retira. La reserva queda contada para que un proveedor caído no invite a insistir.
                db.update("DELETE FROM alta_correo WHERE huella = ?", huella("correo", correo, codigo));
                throw e;
            }
        }
        return ResponseEntity.accepted().body(Map.of("estado", "solicitado"));
    }

    @PostMapping("/verificar")
    @Transactional
    public Map<String, String> verificar(@Valid @RequestBody Verificacion in) {
        String correo = normalizar(in.correo());
        if (!verificada) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        consumir("correo", correo, in.codigo());
        if (usuarios.findByCorreo(correo) != null) return Map.of("estado", "ingresar");
        return Map.of("permiso", emitir("alta", correo));
    }

    @PostMapping("/completar")
    @Transactional
    public ResponseEntity<Map<String, String>> completar(@Valid @RequestBody RegistroIn in) {
        String correo = normalizar(in.correo());
        if (!verificada) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        exigirAutorizacion(in.aceptaDatos());
        consumir("alta", correo, in.permiso());
        return guardar(in, correo);
    }

    private ResponseEntity<Map<String, String>> guardar(RegistroIn in, String correo) {
        if (!verificada && usuarios.findByCorreo(correo) != null)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El correo ya está registrado");
        if (usuarios.findByCorreo(correo) != null)
            return ResponseEntity.badRequest().body(Map.of("error", "Verificación inválida o vencida"));
        Usuario u = new Usuario();
        u.setNombre(in.nombre());
        u.setApellido(in.apellido());
        u.setCorreo(correo);
        u.setTelefono(in.telefono());
        u.setContrasena(encoder.encode(in.contrasena()));
        u.setRol(Usuario.CLIENTE);
        try {
            usuarios.saveAndFlush(u);
        } catch (org.springframework.dao.DataIntegrityViolationException ex) {
            if (ex.getMostSpecificCause() instanceof java.sql.SQLException sql && "23505".equals(sql.getSQLState()))
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Verificación inválida o vencida");
            throw ex;
        }
        // Toda cuenta nueva es un contacto gestionable en el CRM (línea Start IoT, tipo cuenta).
        String nombre = (in.nombre() + " " + (in.apellido() == null ? "" : in.apellido())).trim();
        String codigo = outbox.contacto("startiot", "cuenta", nombre, correo, in.telefono(), null);
        if (Boolean.TRUE.equals(in.aceptaDatos())) {
            // Misma evidencia que Edifica y DriveFlow: la fila solo existe si autorizó, con su fecha.
            RegistroLinea r = new RegistroLinea();
            r.setCodigo(codigo);
            r.setLinea("startiot");
            r.setTipo("cuenta");
            r.setNombre(nombre.length() > 160 ? nombre.substring(0, 160) : nombre);
            r.setEmail(correo);
            r.setTelefono(in.telefono() == null || in.telefono().isBlank() ? null : in.telefono().trim());
            registros.save(r);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("token", jwt.generar(correo, u.getRol()), "rol", u.getRol()));
    }

    @PostMapping("/login")
    public Map<String, String> login(@Valid @RequestBody LoginIn in, jakarta.servlet.http.HttpServletRequest request) {
        String correo = normalizar(in.correo());
        String porCorreo = "login-correo:" + correo, porVisitante = "login-origen:" + origen.de(request);
        // El intento se anota antes de comparar la clave, de forma atómica: los intentos en paralelo también cuentan.
        // El tope por correo existe tenga cuenta o no. Entrar bien borra los intentos de ese correo.
        if (!limites.usar(Map.of(porCorreo, maxLoginCorreo, porVisitante, maxLoginOrigen)))
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Demasiados intentos. Intenta más tarde.");
        Usuario u = usuarios.findByCorreo(correo);
        // Siempre se compara un hash: mismo mensaje y mismo tiempo para correo inexistente o clave errada.
        boolean valida = encoder.matches(in.contrasena(), u == null ? ficticio : u.getContrasena());
        if (u == null || !valida) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos");
        limites.olvidar(porCorreo);
        // Nombre y celular para prellenar el pago y la cotización.
        return Map.of("token", jwt.generar(u.getCorreo(), u.getRol()), "rol", u.getRol(),
                "nombre", u.getNombre() == null ? "" : u.getNombre(), "telefono", u.getTelefono() == null ? "" : u.getTelefono());
    }

    @Override
    public void run(ApplicationArguments args) {
        if (adminEmail.isBlank() || adminPassword.isBlank()) return;
        String correo = adminEmail.trim().toLowerCase();
        Usuario u = usuarios.findByCorreo(correo);
        if (u == null) {
            u = new Usuario();
            u.setCorreo(correo);
            u.setNombre("Administrador");
        }
        u.setRol(Usuario.ADMIN);
        u.setContrasena(encoder.encode(adminPassword));
        usuarios.save(u);
        log.info("Usuario administrador listo: {}", correo);
    }
}
