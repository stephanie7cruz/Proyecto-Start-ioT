package com.StartIot.StartIot;

import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletRequestWrapper;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.Arrays;
import java.util.Collections;

/**
 * Dirección del visitante para límites por origen. No usar getRemoteAddr(): en Cloud Run es una dirección interna
 * común a todos y, tras ForwardedHeaderFilter, sale del primer valor de X-Forwarded-For, que escribe el cliente.
 * Cada proxy de confianza añade al final la dirección que él ve; todo lo que queda a la izquierda es falsificable.
 */
@Component
public class Origen {

    private final int saltos;

    /** Proxies de confianza delante de la API: 1 en Cloud Run (K_SERVICE), 0 en local, 2 si se pone un balanceador. */
    public Origen(@Value("${app.saltos-proxy:}") Integer saltos, @Value("${K_SERVICE:}") String cloudRun) {
        this.saltos = saltos != null ? saltos : cloudRun.isBlank() ? 0 : 1;
    }

    public String de(HttpServletRequest request) {
        // ForwardedHeaderFilter oculta la cabecera: se lee de la petición original.
        ServletRequest original = request;
        while (original instanceof ServletRequestWrapper w) original = w.getRequest();
        String directa = original.getRemoteAddr();
        if (saltos <= 0 || !(original instanceof HttpServletRequest http)) return normalizar(directa, directa);
        var lineas = Collections.list(http.getHeaders("X-Forwarded-For"));
        // Con varias líneas no se sabe en cuál añadió el proxy la dirección real: todas comparten un mismo cupo.
        // Los navegadores no envían la cabecera; un proxy corporativo envía una sola línea.
        if (lineas.size() > 1) return "varias-cabeceras";
        String[] cadena = lineas.stream()
                .flatMap(h -> Arrays.stream(h.split(",", -1))).map(String::trim).toArray(String[]::new);
        return normalizar(cadena.length < saltos ? directa : cadena[cadena.length - saltos], directa);
    }

    /** Solo literales IP (sin DNS). En IPv6 cuenta la red /64: un visitante dispone de todas sus direcciones. */
    private static String normalizar(String ip, String alterna) {
        if (ip == null || !ip.matches("[0-9.]{7,15}|[0-9a-fA-F:.]*:[0-9a-fA-F:.]*")) return alterna;
        try {
            InetAddress a = InetAddress.getByName(ip);
            if (!(a instanceof Inet6Address)) return a.getHostAddress();
            return InetAddress.getByAddress(Arrays.copyOf(Arrays.copyOf(a.getAddress(), 8), 16)).getHostAddress() + "/64";
        } catch (UnknownHostException e) {
            return alterna;
        }
    }
}
