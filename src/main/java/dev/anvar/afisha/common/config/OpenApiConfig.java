package dev.anvar.afisha.common.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.Operation;
import io.swagger.v3.oas.models.PathItem;
import io.swagger.v3.oas.models.headers.Header;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.ArraySchema;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.IntegerSchema;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.media.ObjectSchema;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.media.StringSchema;
import io.swagger.v3.oas.models.responses.ApiResponse;
import io.swagger.v3.oas.models.responses.ApiResponses;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.Map;

// Описание API для Swagger UI: формат ошибок и коды успеха, которые springdoc не выводит сам
@Configuration
public class OpenApiConfig {

    private static final String PROBLEM_REF = "#/components/schemas/Problem";
    private static final String PROBLEM_MEDIA_TYPE = "application/problem+json";

    // Коды успеха, отличные от 200: ключ — "МЕТОД путь"
    private static final Map<String, String> SUCCESS_OVERRIDES = Map.of(
            "POST /api/events", "201",
            "DELETE /api/events/{id}", "204"
    );

    @Bean
    public OpenAPI afishaOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("Afisha API")
                        .version("0.2-SNAPSHOT")
                        .description("Каталог событий. Ошибки — RFC 9457 Problem Details с errorCode, коды описаны в DECISIONS.md."));
    }

    @Bean
    public OpenApiCustomizer errorResponsesCustomizer() {
        return openApi -> {
            if (openApi.getComponents() == null) {
                openApi.setComponents(new Components());
            }
            openApi.getComponents()
                    .addSchemas("Violation", violationSchema())
                    .addSchemas("Problem", problemSchema());
            openApi.getPaths().forEach((path, item) ->
                    item.readOperationsMap().forEach((method, operation) -> {
                        applySuccessOverride(method + " " + path, operation);
                        addErrorResponses(path, method, operation.getResponses());
                        if (method == PathItem.HttpMethod.PATCH) {
                            clearRequiredInBody(openApi, operation);
                        }
                    }));
        };
    }

    // В PATCH любое поле можно не присылать; swagger-core путает @NullOrNotBlank с @NotBlank
    private void clearRequiredInBody(OpenAPI openApi, Operation operation) {
        if (operation.getRequestBody() == null || operation.getRequestBody().getContent() == null) {
            return;
        }
        operation.getRequestBody().getContent().values().forEach(mediaType -> {
            String ref = mediaType.getSchema() == null ? null : mediaType.getSchema().get$ref();
            if (ref != null) {
                Schema<?> body = openApi.getComponents().getSchemas().get(ref.substring(ref.lastIndexOf('/') + 1));
                if (body != null) {
                    body.setRequired(null);
                }
            }
        });
    }

    private void applySuccessOverride(String key, Operation operation) {
        String code = SUCCESS_OVERRIDES.get(key);
        ApiResponses responses = operation.getResponses();
        ApiResponse ok = responses.remove("200");
        if (code == null || ok == null) {
            if (ok != null) {
                responses.addApiResponse("200", ok);
            }
            return;
        }
        if ("204".equals(code)) {
            responses.addApiResponse(code, new ApiResponse().description("No Content"));
        } else {
            ok.description("Created");
            ok.addHeaderObject("Location", new Header()
                    .description("URL созданного ресурса")
                    .schema(new StringSchema().format("uri")));
            responses.addApiResponse(code, ok);
        }
    }

    private void addErrorResponses(String path, PathItem.HttpMethod method, ApiResponses responses) {
        responses.addApiResponse("400", problem(
                "VALIDATION_ERROR, MALFORMED_REQUEST (в том числе неизвестное поле), INVALID_PARAMETER"));
        if (path.contains("{")) {
            responses.addApiResponse("404", problem("Ресурс не найден"));
        }
        if (method != PathItem.HttpMethod.GET) {
            responses.addApiResponse("409", problem(
                    "Нарушено бизнес-правило, дубль (EVENT_ALREADY_EXISTS) или одновременное изменение (CONCURRENT_MODIFICATION)"));
        }
        responses.addApiResponse("500", problem("INTERNAL_ERROR"));
    }

    private ApiResponse problem(String description) {
        return new ApiResponse()
                .description(description)
                .content(new Content().addMediaType(PROBLEM_MEDIA_TYPE,
                        new MediaType().schema(new Schema<>().$ref(PROBLEM_REF))));
    }

    private Schema<?> problemSchema() {
        return new ObjectSchema()
                .description("RFC 9457 Problem Details")
                .addProperty("type", new StringSchema().format("uri"))
                .addProperty("title", new StringSchema())
                .addProperty("status", new IntegerSchema())
                .addProperty("detail", new StringSchema())
                .addProperty("instance", new StringSchema().format("uri"))
                .addProperty("errorCode", new StringSchema().example("VALIDATION_ERROR"))
                .addProperty("timestamp", new StringSchema().format("date-time"))
                .addProperty("violations", new ArraySchema().items(new Schema<>().$ref("#/components/schemas/Violation")));
    }

    private Schema<?> violationSchema() {
        return new ObjectSchema()
                .addProperty("field", new StringSchema().example("price"))
                .addProperty("code", new StringSchema().example("Digits"))
                .addProperty("message", new StringSchema());
    }
}
