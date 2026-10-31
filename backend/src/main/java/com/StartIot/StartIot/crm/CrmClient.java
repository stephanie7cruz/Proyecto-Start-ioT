package com.StartIot.StartIot.crm;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

// Cliente del Apps Script del CRM. Solo el backend conoce la URL y la apiKey.
@Component
public class CrmClient {

    private final HttpClient http = HttpClient.newBuilder()
            .followRedirects(HttpClient.Redirect.NORMAL) // Apps Script responde con 302 a googleusercontent
            .connectTimeout(Duration.ofSeconds(10))
            .build();
    private final ObjectMapper mapper;
    private final String url;
    private final String apiKey;

    public CrmClient(ObjectMapper mapper,
                     @Value("${crm.url}") String url,
                     @Value("${crm.api-key}") String apiKey) {
        this.mapper = mapper;
        this.url = url;
        this.apiKey = apiKey;
    }

    // GET ?action=... ; devuelve el JSON tal cual lo entrega el Apps Script
    public String get(String action) throws IOException, InterruptedException {
        URI uri = URI.create(url + "?action=" + URLEncoder.encode(action, StandardCharsets.UTF_8));
        return send(HttpRequest.newBuilder(uri).GET());
    }

    // POST con la apiKey del servidor; el Apps Script lee el body como texto plano
    public String post(Map<String, Object> payload) throws IOException, InterruptedException {
        Map<String, Object> body = new HashMap<>(payload);
        body.put("apiKey", apiKey);
        return send(HttpRequest.newBuilder(URI.create(url))
                .header("Content-Type", "text/plain;charset=utf-8")
                .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body))));
    }

    private String send(HttpRequest.Builder request) throws IOException, InterruptedException {
        HttpResponse<String> res = http.send(request.timeout(Duration.ofSeconds(30)).build(),
                HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        if (res.statusCode() >= 400) {
            throw new IOException("CRM respondió HTTP " + res.statusCode());
        }
        return res.body();
    }
}
