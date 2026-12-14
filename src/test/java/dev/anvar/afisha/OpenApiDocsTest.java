package dev.anvar.afisha;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class OpenApiDocsTest {

    @Autowired
    MockMvc mvc;

    @Test
    @DisplayName("OpenAPI: коды успеха и ошибок совпадают с реальными ответами API")
    void apiDocsDescribeContract() throws Exception {
        var result = mvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paths['/api/events'].post.responses['201'].headers.Location").exists())
                .andExpect(jsonPath("$.paths['/api/events'].post.responses['200']").doesNotExist())
                .andExpect(jsonPath("$.paths['/api/events'].post.responses['409']").exists())
                .andExpect(jsonPath("$.paths['/api/events'].get.responses['409']").doesNotExist())
                .andExpect(jsonPath("$.paths['/api/events/{id}'].delete.responses['204']").exists())
                .andExpect(jsonPath("$.paths['/api/events/{id}'].get.responses['404']").exists())
                .andExpect(jsonPath("$.paths['/api/events/{id}/publish'].post.responses['409']").exists())
                .andExpect(jsonPath("$.paths['/api/events'].get.parameters[*].name", hasItem("city")))
                .andExpect(jsonPath("$.components.schemas.Problem.properties.errorCode").exists())
                .andExpect(jsonPath("$.components.schemas.UpdateEventRequest.required").doesNotExist())
                .andExpect(jsonPath("$.components.schemas.CreateEventRequest.required", hasItem("title")))
                .andReturn();

        Files.write(Path.of("target", "openapi.json"), result.getResponse().getContentAsByteArray());
    }

    @Test
    @DisplayName("Swagger UI открывается")
    void swaggerUiIsServed() throws Exception {
        mvc.perform(get("/swagger-ui/index.html"))
                .andExpect(status().isOk());
    }
}
