package com.StartIot.StartIot.registro;

import com.StartIot.StartIot.Limites;
import com.StartIot.StartIot.Origen;
import com.StartIot.StartIot.crm.Outbox;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.StartIot.StartIot.model.Tienda.RegistroLinea;
import com.StartIot.StartIot.pedido.PedidoService;
import com.StartIot.StartIot.repository.Repos.RegistroRepo;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Registros de las líneas que no se venden en el portal:
 * AgentWallet (referido: se registra quién llegó por el portal y recibe el código de descuento de Start IoT)
 * y DriveFlow (lista de espera). Uno por correo y línea; repetir el registro devuelve el mismo.
 * Cada registro nuevo va al CRM por crm_outbox con accion registrarContacto.
 */
@RestController
@RequestMapping("/api/registros")
public class RegistroController {

    /** Tipo de registro por línea. */
    private static final Map<String, String> TIPOS = Map.of("agentwallet", "referido", "driveflow", "lista_espera");

    private final RegistroRepo registros;
    private final Outbox outbox;
    private final String codigoReferido;
    private final String urlAgentWallet;
    private final Limites limites;
    private final Origen origen;
    @Value("${registros.max-origen:10}") private int maxRegistros;

    public RegistroController(RegistroRepo registros, Outbox outbox, Limites limites, Origen origen,
                              @Value("${agentwallet.codigo-referido}") String codigoReferido,
                              @Value("${agentwallet.url}") String urlAgentWallet) {
        this.registros = registros;
        this.limites = limites;
        this.origen = origen;
        this.outbox = outbox;
        this.codigoReferido = codigoReferido;
        this.urlAgentWallet = urlAgentWallet;
    }

    public record RegistroIn(@NotBlank @Pattern(regexp = "agentwallet|driveflow") String linea,
                             @NotBlank @Size(max = 160) String nombre,
                             @NotBlank @Email @Size(max = 190) String email,
                             @Size(max = 40) String telefono,
                             @AssertTrue(message = "Debes autorizar el tratamiento de datos") boolean aceptaDatos) {}

    @PostMapping
    @Transactional
    public ResponseEntity<Map<String, Object>> registrar(@Valid @RequestBody RegistroIn in, jakarta.servlet.http.HttpServletRequest request) {
        if (!limites.usar("registros:" + origen.de(request), maxRegistros))
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Demasiadas solicitudes. Intenta más tarde.");
        String email = in.email().trim().toLowerCase(java.util.Locale.ROOT);
        String tipo = TIPOS.get(in.linea());
        var existente = registros.findByEmailAndLineaAndTipo(email, in.linea(), tipo);
        RegistroLinea r = existente.orElseGet(() -> {
            RegistroLinea n = new RegistroLinea();
            n.setCodigo(PedidoService.codigo("REG-", 8));
            n.setLinea(in.linea());
            n.setTipo(tipo);
            n.setNombre(in.nombre().trim());
            n.setEmail(email);
            n.setTelefono(in.telefono() == null || in.telefono().isBlank() ? null : in.telefono().trim());
            return registros.save(n);
        });
        if (existente.isEmpty()) {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("codigo", r.getCodigo());
            payload.put("linea", r.getLinea());
            payload.put("tipo", r.getTipo());
            payload.put("nombre", r.getNombre());
            payload.put("email", r.getEmail());
            payload.put("telefono", r.getTelefono());
            if ("agentwallet".equals(r.getLinea())) payload.put("codigoReferido", codigoReferido);
            outbox.encolar("registrarContacto", r.getCodigo(), payload);
        }
        Map<String, Object> out = new LinkedHashMap<>();
        // No indicar si el correo ya figuraba en esta línea ni exponer el identificador interno.
        out.put("linea", r.getLinea());
        out.put("tipo", r.getTipo());
        if ("agentwallet".equals(r.getLinea())) {
            out.put("codigoReferido", codigoReferido);
            out.put("url", urlAgentWallet);
        }
        return ResponseEntity.ok(out);
    }
}
