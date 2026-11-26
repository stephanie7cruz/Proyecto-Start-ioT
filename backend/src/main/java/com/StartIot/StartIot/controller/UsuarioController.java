package com.StartIot.StartIot.controller;

import com.StartIot.StartIot.JwtUtil;
import com.StartIot.StartIot.crm.Outbox;
import com.StartIot.StartIot.model.Usuario;
import com.StartIot.StartIot.repository.IusuarioRepository;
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

    public UsuarioController(IusuarioRepository usuarios, PasswordEncoder encoder, JwtUtil jwt, Outbox outbox,
                             @Value("${app.admin.email:}") String adminEmail,
                             @Value("${app.admin.password:}") String adminPassword) {
        this.usuarios = usuarios;
        this.encoder = encoder;
        this.jwt = jwt;
        this.outbox = outbox;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
    }

    public record RegistroIn(@NotBlank @Size(max = 120) String nombre, @Size(max = 120) String apellido,
                             @NotBlank @Email @Size(max = 190) String correo,
                             @NotBlank @Size(min = 10, max = 72) String contrasena, @Size(max = 40) String telefono) {}

    public record LoginIn(@NotBlank String correo, @NotBlank String contrasena) {}

    @PostMapping("/crear")
    public ResponseEntity<Map<String, String>> crear(@Valid @RequestBody RegistroIn in) {
        String correo = in.correo().trim().toLowerCase();
        if (usuarios.findByCorreo(correo) != null) throw new ResponseStatusException(HttpStatus.CONFLICT, "El correo ya está registrado");
        Usuario u = new Usuario();
        u.setNombre(in.nombre());
        u.setApellido(in.apellido());
        u.setCorreo(correo);
        u.setTelefono(in.telefono());
        u.setContrasena(encoder.encode(in.contrasena()));
        u.setRol(Usuario.CLIENTE);
        usuarios.save(u);
        // Toda cuenta nueva es un contacto gestionable en el CRM (línea Start IoT, tipo cuenta).
        String nombre = (in.nombre() + " " + (in.apellido() == null ? "" : in.apellido())).trim();
        outbox.contacto("startiot", "cuenta", nombre, correo, in.telefono(), null);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("token", jwt.generar(correo, u.getRol()), "rol", u.getRol()));
    }

    @PostMapping("/login")
    public Map<String, String> login(@Valid @RequestBody LoginIn in) {
        Usuario u = usuarios.findByCorreo(in.correo().trim().toLowerCase());
        // Mismo mensaje para correo inexistente o clave errada: no revela qué cuentas existen.
        if (u == null || !encoder.matches(in.contrasena(), u.getContrasena())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos");
        }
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
