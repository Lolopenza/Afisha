package dev.anvar.afisha;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Каждый тест — строка таблицы «Проверки по правилам» из ТЗ этапа 1, номер в @DisplayName.
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class EventRulesTest {

    private static final String API = "/api/events";
    private static final String MISSING_ID = "00000000-0000-0000-0000-000000000000";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JsonMapper jsonMapper;

    @Autowired
    private JdbcTemplate jdbc;

    @BeforeEach
    void cleanDatabase() {
        jdbc.update("delete from afisha_event");
    }

    @Test
    @DisplayName("1: создать событие с валидными полями — DRAFT, есть id и createdAt")
    void createValidEvent() throws Exception {
        create(validEvent())
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", notNullValue()))
                .andExpect(jsonPath("$.id").value(notNullValue()))
                .andExpect(jsonPath("$.createdAt").value(notNullValue()))
                .andExpect(jsonPath("$.status").value("DRAFT"));
    }

    @Test
    @DisplayName("2a: publish у DRAFT — PUBLISHED")
    void publishDraft() throws Exception {
        String id = createdId(validEvent());

        mvc.perform(post(API + "/{id}/publish", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"));
    }

    @Test
    @DisplayName("2b: cancel у DRAFT и у PUBLISHED — CANCELLED")
    void cancelDraftAndPublished() throws Exception {
        String draft = createdId(validEvent());
        String published = createdId(validEvent("Другой зал"));
        publish(published);

        mvc.perform(post(API + "/{id}/cancel", draft))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));
        mvc.perform(post(API + "/{id}/cancel", published))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));
    }

    @Test
    @DisplayName("2c: publish у PUBLISHED и CANCELLED, cancel у CANCELLED — 409")
    void invalidTransitions() throws Exception {
        String published = createdId(validEvent());
        publish(published);
        String cancelled = createdId(validEvent("Другой зал"));
        cancel(cancelled);

        mvc.perform(post(API + "/{id}/publish", published))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("INVALID_STATUS_TRANSITION"));
        mvc.perform(post(API + "/{id}/publish", cancelled))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("INVALID_STATUS_TRANSITION"));
        mvc.perform(post(API + "/{id}/cancel", cancelled))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("INVALID_STATUS_TRANSITION"));
    }

    @Test
    @DisplayName("3: publish события, у которого startsAt уже в прошлом — 409")
    void publishStartedEvent() throws Exception {
        String id = createdId(validEvent());
        // Через API прошлое время не задать, поэтому правим БД напрямую, как сказано в ТЗ.
        jdbc.update("update afisha_event set starts_at = now() - interval '1 hour' where id = ?", UUID.fromString(id));

        mvc.perform(post(API + "/{id}/publish", id))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("EVENT_ALREADY_STARTED"));
    }

    @Test
    @DisplayName("4a: PATCH любых полей у DRAFT — поля изменились")
    void patchAllFieldsOfDraft() throws Exception {
        String id = createdId(validEvent());
        Instant newStart = inDays(60);
        Map<String, Object> changes = Map.of(
                "title", "Новое название",
                "description", "Новое описание",
                "category", "THEATRE",
                "city", "Уфа",
                "venueName", "Новый зал",
                "startsAt", newStart.toString(),
                "durationMinutes", 90,
                "price", 250.50,
                "capacity", 42
        );

        patchEvent(id, changes)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Новое название"))
                .andExpect(jsonPath("$.description").value("Новое описание"))
                .andExpect(jsonPath("$.category").value("THEATRE"))
                .andExpect(jsonPath("$.city").value("Уфа"))
                .andExpect(jsonPath("$.venueName").value("Новый зал"))
                .andExpect(jsonPath("$.startsAt").value(newStart.toString()))
                .andExpect(jsonPath("$.durationMinutes").value(90))
                .andExpect(jsonPath("$.price").value(250.50))
                .andExpect(jsonPath("$.capacity").value(42));
    }

    @Test
    @DisplayName("4b: PATCH title у PUBLISHED — 409")
    void patchTitleOfPublished() throws Exception {
        String id = createdId(validEvent());
        publish(id);

        patchEvent(id, Map.of("title", "Новое название"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("PUBLISHED_EVENT_MODIFICATION_FORBIDDEN"))
                .andExpect(jsonPath("$.violations[*].field").value(hasItem("title")));
    }

    @Test
    @DisplayName("4c: PATCH description, price, capacity у PUBLISHED — поля изменились")
    void patchAllowedFieldsOfPublished() throws Exception {
        String id = createdId(validEvent());
        publish(id);

        patchEvent(id, Map.of("description", "Добавили гостя", "price", 999.99, "capacity", 10))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"))
                .andExpect(jsonPath("$.description").value("Добавили гостя"))
                .andExpect(jsonPath("$.price").value(999.99))
                .andExpect(jsonPath("$.capacity").value(10));
    }

    @Test
    @DisplayName("4d: PATCH чего угодно у CANCELLED — 409")
    void patchCancelled() throws Exception {
        String id = createdId(validEvent());
        cancel(id);

        patchEvent(id, Map.of("description", "Всё-таки состоится"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("EVENT_CANCELLED"));
    }

    @Test
    @DisplayName("5a: DELETE у DRAFT, потом GET — 404")
    void deleteDraft() throws Exception {
        String id = createdId(validEvent());

        mvc.perform(delete(API + "/{id}", id)).andExpect(status().isNoContent());
        mvc.perform(get(API + "/{id}", id))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.errorCode").value("EVENT_NOT_FOUND"));
    }

    @Test
    @DisplayName("5b: DELETE у PUBLISHED и CANCELLED — 409")
    void deleteNotDraft() throws Exception {
        String published = createdId(validEvent());
        publish(published);
        String cancelled = createdId(validEvent("Другой зал"));
        cancel(cancelled);

        mvc.perform(delete(API + "/{id}", published))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("EVENT_DELETION_FORBIDDEN"));
        mvc.perform(delete(API + "/{id}", cancelled))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("EVENT_DELETION_FORBIDDEN"));
    }

    @Test
    @DisplayName("6a: два события с одинаковыми city, venueName, startsAt — второе 409")
    void duplicateEvent() throws Exception {
        create(validEvent()).andExpect(status().isCreated());

        create(validEvent())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("EVENT_ALREADY_EXISTS"));
    }

    @Test
    @DisplayName("6b: то же, но другой регистр в venueName — 409")
    void duplicateIgnoresCase() throws Exception {
        create(validEvent("Филармония")).andExpect(status().isCreated());

        create(validEvent("фИЛАРМОНИЯ"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("EVENT_ALREADY_EXISTS"));
    }

    @Test
    @DisplayName("6c: то же, но первое CANCELLED — второе создаётся")
    void cancelledIsNotDuplicate() throws Exception {
        String first = createdId(validEvent());
        cancel(first);

        create(validEvent()).andExpect(status().isCreated());
    }

    @Test
    @DisplayName("6d: PATCH, который создаёт дубль — 409")
    void patchCreatingDuplicate() throws Exception {
        create(validEvent("Филармония")).andExpect(status().isCreated());
        String other = createdId(validEvent("Другой зал"));

        patchEvent(other, Map.of("venueName", "ФИЛАРМОНИЯ"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("EVENT_ALREADY_EXISTS"));
    }

    @Test
    @DisplayName("Приёмка: два одновременных одинаковых POST — один 201 и один 409")
    void concurrentDuplicatePosts() throws Exception {
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            // Несколько раундов, чтобы запросы действительно пересеклись по времени.
            for (int round = 0; round < 5; round++) {
                Map<String, Object> event = validEvent();
                event.put("startsAt", inDays(10 + round).toString());
                String body = jsonMapper.writeValueAsString(event);
                CountDownLatch start = new CountDownLatch(1);

                List<Future<Integer>> results = new ArrayList<>();
                for (int i = 0; i < 2; i++) {
                    results.add(pool.submit(() -> {
                        start.await();
                        return mvc.perform(post(API).contentType(MediaType.APPLICATION_JSON).content(body))
                                .andReturn().getResponse().getStatus();
                    }));
                }
                start.countDown();

                List<Integer> statuses = new ArrayList<>();
                for (Future<Integer> result : results) {
                    statuses.add(result.get());
                }
                assertThat(statuses).as("раунд %d", round).containsExactlyInAnyOrder(201, 409);
            }
        }
    }

    @Test
    @DisplayName("7: title из пробелов — 400, city \" Москва \" сохраняется как \"Москва\"")
    void whitespaceIsTrimmed() throws Exception {
        Map<String, Object> blankTitle = validEvent();
        blankTitle.put("title", "   ");
        create(blankTitle)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.violations[*].field").value(hasItem("title")));

        Map<String, Object> paddedCity = validEvent();
        paddedCity.put("city", " Москва ");
        create(paddedCity)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.city").value("Москва"));
    }

    @Test
    @DisplayName("8: создать или PATCH с startsAt в прошлом — 400")
    void startsAtInPast() throws Exception {
        String past = Instant.now().minus(1, ChronoUnit.DAYS).toString();

        Map<String, Object> event = validEvent();
        event.put("startsAt", past);
        create(event)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.violations[*].field").value(hasItem("startsAt")));

        String id = createdId(validEvent());
        patchEvent(id, Map.of("startsAt", past))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.violations[*].field").value(hasItem("startsAt")));
    }

    @Test
    @DisplayName("9: price = 10.999 и price = -1 — 400")
    void invalidPrice() throws Exception {
        for (double price : new double[]{10.999, -1}) {
            Map<String, Object> event = validEvent();
            event.put("price", price);
            create(event)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"))
                    .andExpect(jsonPath("$.violations[*].field").value(hasItem("price")));
        }
    }

    @Test
    @DisplayName("10a: список с from и to, startsAt ровно равен from — событие в списке")
    void fromBoundaryIsInclusive() throws Exception {
        Instant startsAt = inDays(20);
        Map<String, Object> event = validEvent();
        event.put("startsAt", startsAt.toString());
        String id = createdId(event);
        publish(id);

        mvc.perform(get(API)
                        .param("from", startsAt.toString())
                        .param("to", startsAt.plus(1, ChronoUnit.DAYS).toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].id").value(hasItem(id)));
    }

    @Test
    @DisplayName("10b: from позже to — 400")
    void fromAfterTo() throws Exception {
        mvc.perform(get(API)
                        .param("from", inDays(10).toString())
                        .param("to", inDays(5).toString()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"));
    }

    @Test
    @DisplayName("—: GET с id не UUID, category = XYZ, size = 51, page = -1 — 400")
    void invalidParameters() throws Exception {
        mvc.perform(get(API + "/{id}", "not-a-uuid"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("INVALID_PARAMETER"));
        mvc.perform(get(API).param("category", "XYZ"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.violations[*].field").value(hasItem("category")));
        mvc.perform(get(API).param("size", "51"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.violations[*].field").value(hasItem("size")));
        mvc.perform(get(API).param("page", "-1"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.violations[*].field").value(hasItem("page")));
    }

    @Test
    @DisplayName("—: GET, PATCH, DELETE несуществующего id — 404")
    void missingEvent() throws Exception {
        mvc.perform(get(API + "/{id}", MISSING_ID))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.errorCode").value("EVENT_NOT_FOUND"));
        patchEvent(MISSING_ID, Map.of("price", 100))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.errorCode").value("EVENT_NOT_FOUND"));
        mvc.perform(delete(API + "/{id}", MISSING_ID))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.errorCode").value("EVENT_NOT_FOUND"));
    }

    private Map<String, Object> validEvent() {
        return validEvent("Филармония");
    }

    private Map<String, Object> validEvent(String venueName) {
        Map<String, Object> event = new LinkedHashMap<>();
        event.put("title", "Джазовый вечер");
        event.put("description", "Квартет и гости");
        event.put("category", "CONCERT");
        event.put("city", "Казань");
        event.put("venueName", venueName);
        event.put("startsAt", inDays(30).toString());
        event.put("durationMinutes", 120);
        event.put("price", 1500.00);
        event.put("capacity", 300);
        return event;
    }

    // Фиксированная дата далеко в будущем, без долей секунды: дубли должны совпадать по startsAt точно.
    private static Instant inDays(int days) {
        return Instant.parse("2036-01-01T19:00:00Z").plus(days, ChronoUnit.DAYS);
    }

    private ResultActions create(Map<String, Object> event) throws Exception {
        return mvc.perform(post(API)
                .contentType(MediaType.APPLICATION_JSON)
                .content(jsonMapper.writeValueAsString(event)));
    }

    private String createdId(Map<String, Object> event) throws Exception {
        String body = create(event)
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private ResultActions patchEvent(String id, Map<String, Object> changes) throws Exception {
        return mvc.perform(patch(API + "/{id}", id)
                .contentType(MediaType.APPLICATION_JSON)
                .content(jsonMapper.writeValueAsString(changes)));
    }

    private void publish(String id) throws Exception {
        mvc.perform(post(API + "/{id}/publish", id)).andExpect(status().isOk());
    }

    private void cancel(String id) throws Exception {
        mvc.perform(post(API + "/{id}/cancel", id)).andExpect(status().isOk());
    }
}
