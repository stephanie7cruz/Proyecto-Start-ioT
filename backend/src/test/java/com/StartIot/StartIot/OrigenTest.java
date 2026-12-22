package com.StartIot.StartIot;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.assertj.core.api.Assertions.assertThat;

class OrigenTest {

    private static String de(Integer saltos, String servicio, String... cabeceras) {
        var r = new MockHttpServletRequest();
        r.setRemoteAddr("169.254.169.126");
        for (String c : cabeceras) r.addHeader("X-Forwarded-For", c);
        // Envuelta como en producción, donde el filtro de Spring ya eliminó la cabecera.
        return new Origen(saltos, servicio).de(new org.springframework.web.filter.ForwardedHeaderFilter() {
            jakarta.servlet.http.HttpServletRequest vista;
            jakarta.servlet.http.HttpServletRequest pasar() {
                try {
                    doFilterInternal(r, new org.springframework.mock.web.MockHttpServletResponse(),
                            (req, res) -> vista = (jakarta.servlet.http.HttpServletRequest) req);
                } catch (Exception e) {
                    throw new IllegalStateException(e);
                }
                return vista;
            }
        }.pasar());
    }

    @Test
    void soloCuentaLoQueAnadeLaPlataforma() {
        assertThat(de(null, "api", "203.0.113.7")).isEqualTo("203.0.113.7");
        assertThat(de(null, "api", "198.51.100.1, 192.0.2.1, 203.0.113.7")).isEqualTo("203.0.113.7");
        // Varias líneas: no se sabe en cuál escribió la plataforma, así que todas comparten un cupo.
        assertThat(de(null, "api", "198.51.100.1", "203.0.113.7")).isEqualTo("varias-cabeceras");
        assertThat(de(null, "api", "203.0.113.7", "9.9.9.9")).isEqualTo("varias-cabeceras");
        // Balanceador delante de Cloud Run: visitante, balanceador.
        assertThat(de(2, "api", "198.51.100.1, 203.0.113.7, 192.0.2.80")).isEqualTo("203.0.113.7");
    }

    @Test
    void sinCabeceraFiableUsaLaConexion() {
        assertThat(de(null, "api")).isEqualTo("169.254.169.126");
        assertThat(de(2, "api", "203.0.113.7")).isEqualTo("169.254.169.126");
        assertThat(de(null, "", "203.0.113.7")).isEqualTo("169.254.169.126");
        for (String basura : new String[]{"", "unknown", "203.0.113.7,", "ejemplo.invalid", "999.1.1.1", ":::", "a:b"})
            assertThat(de(null, "api", basura)).as(basura).isEqualTo("169.254.169.126");
    }

    @Test
    void ipv6CuentaPorRed() {
        assertThat(de(null, "api", "2001:db8:1:2::1")).isEqualTo(de(null, "api", "2001:db8:1:2:ffff::9"));
        assertThat(de(null, "api", "2001:db8:1:3::1")).isNotEqualTo(de(null, "api", "2001:db8:1:2::1"));
        assertThat(de(null, "api", "::ffff:203.0.113.7")).isEqualTo("203.0.113.7");
    }
}
