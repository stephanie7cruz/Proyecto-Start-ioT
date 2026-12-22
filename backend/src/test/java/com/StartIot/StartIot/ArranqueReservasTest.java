package com.StartIot.StartIot;

import com.StartIot.StartIot.crm.CrmClient;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import static org.assertj.core.api.Assertions.assertThat;

class ArranqueReservasTest {
    static void preparar(DynamicPropertyRegistry propiedades, String version) {
        String url = "jdbc:h2:mem:reservas" + version
                + ";MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH;DB_CLOSE_DELAY=-1";
        Flyway inicial = Flyway.configure().dataSource(url, "sa", "").target(version).load();
        inicial.migrate();
        assertThat(inicial.info().current().getVersion().getVersion()).isEqualTo(version);
        propiedades.add("spring.datasource.url", () -> url);
    }

    @SpringBootTest(properties = {
            "spring.datasource.username=sa", "spring.datasource.password=",
            "app.admin.email=admin@startiot.co", "app.admin.password=clave-admin-de-prueba",
            "app.tick-ms=3600000", "app.internal-token=token-interno-de-prueba"})
    @DirtiesContext
    abstract static class Arranque {
        @MockitoBean CrmClient crm;

        @Test
        void arrancaConReservas(@Autowired Flyway flyway, @Autowired JdbcTemplate db) {
            assertThat(flyway.getConfiguration().isOutOfOrder()).isFalse();
            flyway.validate();
            assertThat(flyway.info().current().getVersion().getVersion()).isEqualTo("14");
            assertThat(db.queryForObject("select count(*) from alta_mutex where id = 64", Integer.class)).isOne();
            assertThat(db.queryForObject("select count(*) from cierre_inventario where id = 1", Integer.class)).isOne();
        }
    }

    @Nested
    class DesdeStaging extends Arranque {
        @DynamicPropertySource
        static void staging(DynamicPropertyRegistry props) { preparar(props, "10"); }
    }

    @Nested
    class DesdeRegistro extends Arranque {
        @DynamicPropertySource
        static void registro(DynamicPropertyRegistry props) { preparar(props, "13"); }
    }
}
