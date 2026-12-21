package com.StartIot.StartIot.pedido;

import com.StartIot.StartIot.crm.CrmClient;
import com.StartIot.StartIot.model.Tienda.CrmOutbox;
import com.StartIot.StartIot.repository.Repos.OutboxRepo;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import java.util.List;
import static org.mockito.Mockito.*;
import static org.assertj.core.api.Assertions.assertThat;

@ExtendWith(OutputCaptureExtension.class)
class PrivacidadCrmTest {
    @Test
    void rechazoNoExponeRespuesta(CapturedOutput output) throws Exception {
        var repo = mock(OutboxRepo.class);
        var crm = mock(CrmClient.class);
        var item = new CrmOutbox();
        item.setPayload("{}");
        item.setAccion("registrarContacto");
        when(repo.findTop50ByEnviadoEnIsNullAndIntentosLessThanOrderByIdAsc(anyInt()))
                .thenReturn(List.of(item));
        when(crm.post(anyMap())).thenReturn("{\"success\":false,\"email\":\"fixture@example.invalid\"}");
        var tareas = new Tareas(repo, null, crm, null, null, null, null, new ObjectMapper(), null, "https://crm.invalid", "");
        assertThat(tareas.enviarOutbox()).isZero();
        verify(repo).save(item);
        assertThat(item.getIntentos()).isEqualTo(1);
        assertThat(item.getUltimoError()).isNotBlank().doesNotContain("fixture@example.invalid");
        assertThat(output.getAll()).doesNotContain("fixture@example.invalid");
    }
}
