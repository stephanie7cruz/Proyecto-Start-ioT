package com.StartIot.StartIot;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.List;
import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * La rama, cat06/kit02 (V1–V11) y la imagen publicada (V1–V10) deben arrancar sobre la base que deje cualquiera de
 * ellas, sin out-of-order (cat06 no lo tiene). Con -Dtest.jdbc corre en PostgreSQL, un esquema por caso.
 */
class MigracionesParalelasTest {

    @TempDir Path tmp;
    private static final Path RAMA = Path.of("src/main/resources/db/migration");
    private static final String URL = System.getProperty("test.jdbc",
            "jdbc:h2:mem:paralelas;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH;DB_CLOSE_DELAY=-1");

    /** Copia las migraciones de la rama hasta la versión dada: lo que trae otra imagen. */
    private String hasta(int max) throws Exception {
        Path dir = Files.createDirectories(tmp.resolve("v" + max));
        try (var s = Files.list(RAMA)) {
            for (Path f : s.toList())
                if (Integer.parseInt(f.getFileName().toString().replaceAll("^V(\\d+)__.*", "$1")) <= max)
                    Files.copy(f, dir.resolve(f.getFileName()));
        }
        return "filesystem:" + dir.toAbsolutePath();
    }

    /** Arranca como Spring Boot: migrate valida antes y falla si no puede. */
    private List<String> arrancar(String esquema, String migraciones) {
        Flyway f = Flyway.configure().dataSource(URL, System.getProperty("spring.datasource.username", "sa"),
                System.getProperty("spring.datasource.password", "")).schemas(esquema).locations(migraciones).load();
        f.migrate();
        return Arrays.stream(f.info().applied()).filter(m -> m.getVersion() != null).map(m -> m.getVersion().getVersion()).toList();
    }

    @Test
    void sinOutOfOrder() throws Exception {
        Properties app = new Properties();
        try (InputStream in = getClass().getResourceAsStream("/application.properties")) {
            app.load(in);
        }
        assertThat(app.getProperty("spring.flyway.out-of-order", "false")).isEqualTo("false");
    }

    @Test
    void cat06SinOutOfOrderSobreLaBaseDeLaRama() throws Exception {
        String rama = "filesystem:" + RAMA.toAbsolutePath();
        arrancar("caso_a", rama);
        assertThat(arrancar("caso_a", hasta(11))).containsExactly("1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14");
    }

    @Test
    void ramaSinRebaseSobreUnaBaseConLaV11DeCat06() throws Exception {
        arrancar("caso_b", hasta(11));
        assertThat(arrancar("caso_b", "filesystem:" + RAMA.toAbsolutePath()))
                .containsExactly("1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14");
    }

    @Test
    void stagingEnV10YVueltaALaImagenPublicada() throws Exception {
        String publicada = hasta(10);
        arrancar("caso_c", publicada);
        assertThat(arrancar("caso_c", "filesystem:" + RAMA.toAbsolutePath())).hasSize(14);
        assertThat(arrancar("caso_c", publicada)).hasSize(14);  // la imagen anterior ignora las versiones futuras
    }
}
