package com.StartIot.StartIot;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;

import java.io.InputStream;
import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;

/** La V11 de cat06/kit02 llega después de V12 y V13: la API debe arrancar y aplicarla. */
class MigracionesParalelasTest {

    @Test
    void v11TardiaSeAplicaSinImpedirElArranque() throws Exception {
        Properties app = new Properties();
        try (InputStream in = getClass().getResourceAsStream("/application.properties")) {
            app.load(in);
        }
        boolean fueraDeOrden = Boolean.parseBoolean(app.getProperty("spring.flyway.out-of-order", "false"));
        String url = "jdbc:h2:mem:paralelas;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH;DB_CLOSE_DELAY=-1";
        Flyway.configure().dataSource(url, "sa", "").locations("classpath:db/migration").load().migrate();
        var tarde = Flyway.configure().dataSource(url, "sa", "").outOfOrder(fueraDeOrden)
                .locations("classpath:db/migration", "classpath:db/v11-cat06").load();
        tarde.migrate();
        assertThat(java.util.Arrays.stream(tarde.info().applied()).map(m -> m.getVersion().getVersion()))
                .containsExactly("1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "12", "13", "11");
        assertThat(tarde.info().pending()).isEmpty();
    }
}
