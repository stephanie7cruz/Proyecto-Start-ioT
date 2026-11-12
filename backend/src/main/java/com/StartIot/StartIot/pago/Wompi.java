package com.StartIot.StartIot.pago;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

/**
 * Wompi Web Checkout: firma de integridad para el pago y verificación del checksum de eventos.
 * https://docs.wompi.co/docs/colombia/widget-checkout-web/ · https://docs.wompi.co/docs/colombia/eventos/
 */
@Component
public class Wompi {

    private final String publicKey;
    private final String integritySecret;
    private final String eventsSecret;
    private final String checkoutUrl;
    private final String redirectBase;

    public Wompi(@Value("${wompi.public-key:}") String publicKey,
                 @Value("${wompi.integrity-secret:}") String integritySecret,
                 @Value("${wompi.events-secret:}") String eventsSecret,
                 @Value("${wompi.checkout-url:https://checkout.wompi.co/p/}") String checkoutUrl,
                 @Value("${wompi.redirect-base:http://localhost:4200/pedido/}") String redirectBase) {
        this.publicKey = publicKey;
        this.integritySecret = integritySecret;
        this.eventsSecret = eventsSecret;
        this.checkoutUrl = checkoutUrl;
        this.redirectBase = redirectBase;
    }

    public boolean configurado() {
        return !publicKey.isBlank() && !integritySecret.isBlank();
    }

    /** SHA256(referencia + montoEnCentavos + moneda + secretoIntegridad). */
    public static String firmaIntegridad(String referencia, long centavos, String moneda, String secreto) {
        return sha256(referencia + centavos + moneda + secreto);
    }

    /** URL del Web Checkout con la firma; null si Wompi no está configurado (desarrollo). */
    public String urlCheckout(String referencia, long centavos, String codigoPedido, String email) {
        if (!configurado()) return null;
        return UriComponentsBuilder.fromUriString(checkoutUrl)
                .queryParam("public-key", publicKey)
                .queryParam("currency", "COP")
                .queryParam("amount-in-cents", centavos)
                .queryParam("reference", referencia)
                .queryParam("signature:integrity", firmaIntegridad(referencia, centavos, "COP", integritySecret))
                .queryParam("redirect-url", redirectBase + codigoPedido)
                .queryParam("customer-data:email", email)
                .encode().build().toUriString();
    }

    /**
     * Checksum del evento: SHA256(valores de signature.properties tomados de data + timestamp + secretoEventos).
     */
    public boolean eventoValido(JsonNode evento) {
        return eventoValido(evento, eventsSecret);
    }

    public static boolean eventoValido(JsonNode evento, String secreto) {
        if (secreto == null || secreto.isBlank()) return false;
        JsonNode firma = evento.path("signature");
        JsonNode data = evento.path("data");
        if (!firma.path("properties").isArray() || firma.path("checksum").asText().isBlank()) return false;
        StringBuilder sb = new StringBuilder();
        for (JsonNode prop : firma.path("properties")) {
            JsonNode valor = data;
            for (String parte : prop.asText().split("\\.")) valor = valor.path(parte);
            if (valor.isMissingNode() || valor.isNull()) return false;
            sb.append(valor.asText());
        }
        sb.append(evento.path("timestamp").asText()).append(secreto);
        return MessageDigest.isEqual(
                sha256(sb.toString()).getBytes(StandardCharsets.US_ASCII),
                firma.path("checksum").asText().toLowerCase().getBytes(StandardCharsets.US_ASCII));
    }

    static String sha256(String texto) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(texto.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
