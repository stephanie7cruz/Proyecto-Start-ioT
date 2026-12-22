package com.StartIot.StartIot.pedido;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** Contratos HTTP de la tienda. El precio nunca viene del navegador: se calcula en el servidor. */
public final class Dto {
    private Dto() {}

    public record ClienteIn(
            @NotBlank @Size(max = 160) String nombre,
            @NotBlank @Email @Size(max = 190) String email,
            @NotBlank @Pattern(regexp = "^[+0-9 ()-]{7,20}$", message = "teléfono inválido") String telefono,
            @Size(max = 40) String documento) {}

    public record DireccionIn(
            @NotBlank @Size(max = 80) String departamento,
            @NotBlank @Size(max = 80) String ciudad,
            @NotBlank @Size(max = 200) String linea1,
            @Size(max = 200) String linea2,
            @Size(max = 500) String notas) {}

    public record ItemIn(
            @NotBlank @Size(max = 80) String slug,
            @Min(1) @Max(99) int cantidad,
            @Size(max = 300) String detalle) {}

    public record CheckoutIn(
            @NotNull @Valid ClienteIn cliente,
            @NotNull @Valid DireccionIn direccion,
            @NotEmpty @Size(max = 50) List<@Valid ItemIn> items,
            @AssertTrue(message = "debes aceptar términos y tratamiento de datos") boolean aceptaTerminos,
            @Size(max = 200) String origen) {}

    public record CheckoutOut(String codigo, BigDecimal total, String checkoutUrl) {}

    public record ItemOut(String slug, String nombre, BigDecimal precioUnitario, int cantidad, String detalle) {}

    /** Seguimiento público: sin datos personales salvo el primer nombre y la ciudad. */
    public record SeguimientoOut(String codigo, String estado, String nombre, String ciudad, BigDecimal total,
                                 List<ItemOut> items, String pago, String envio, String transportadora, String guia,
                                 Instant creadoEn, Instant actualizadoEn) {}

    public record KitIn(
            @NotBlank @Pattern(regexp = "startiot|driveflow|agentwallet|start-ai") String linea,
            @NotBlank @Size(max = 30) String activo,
            @NotEmpty @Size(max = 50) List<@Valid ItemIn> items,
            @Email String email,
            Boolean aceptaDatos) {}
}
