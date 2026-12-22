package com.StartIot.StartIot.pedido;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Precios.categoriaDe es copia de categoriaDe() del front. Este JSON lo corre también ng test
 * (categorias.contrato.spec.ts): si una de las dos cambia sola, falla una de las dos suites (IOT-CAT-06).
 */
class CategoriasContratoTest {

    @Test
    void javaYTypescriptAgrupanIgualLasCategoriasDelCrm() throws Exception {
        // mvn corre en backend/ (también en el CI: working-directory: backend, con el repo completo).
        JsonNode casos = new ObjectMapper().readTree(Path.of("../frontend/src/app/core/services/categorias.contrato.json").toFile()).path("casos");
        assertThat(casos.size()).isGreaterThan(30);
        for (JsonNode c : casos) {
            assertThat(Precios.categoriaDe(c.path("categoria").asText(), c.path("nombre").asText()))
                    .as("«%s» / «%s»", c.path("categoria").asText(), c.path("nombre").asText())
                    .isEqualTo(c.path("esperado").asText());
        }
    }
}
