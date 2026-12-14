# Афиша

Сервис каталога событий: организатор заводит события, публикует и отменяет их, посетитель смотрит список и карточку. Пользователей и авторизации пока нет.

Spring Boot 4, Java 21, PostgreSQL 18, Flyway. Решения и их причины описаны в [DECISIONS.md](DECISIONS.md).

## Запуск с нуля

Нужен только Docker с Compose.

```bash
git clone git@github.com:Lolopenza/Afisha.git
cd Afisha
cp .env.example .env
```

Откройте `.env` и впишите любой пароль в `DB_PASSWORD`: с пустым паролем Postgres не стартует. Остальные значения можно оставить.

```bash
docker compose up --build
```

Compose поднимет базу, дождётся её готовности и запустит приложение и фронт. Схему создают миграции Flyway при старте.

- фронт: `http://localhost:3000` (порт `WEB_PORT` в `.env`), nginx проксирует `/api` на приложение;
- API: `http://localhost:1616` (порт `APP_PORT`);
- Swagger UI: `http://localhost:1616/swagger-ui.html`.

Остановить: `Ctrl+C` или `docker compose down`. Удалить вместе с данными: `docker compose down -v`.

## Разработка

Нужны Java 21 и Docker.

```bash
docker compose up -d db   # только база, порт DB_PORT из .env
./mvnw spring-boot:run    # приложение читает .env само
```

Без своей базы, на временном Postgres из Testcontainers:

```bash
./mvnw spring-boot:test-run
```

### Профиль `dev`: SQL в логе

В профиле `dev` в лог пишутся SQL-запросы Hibernate с параметрами. Без профиля SQL в логе нет. Настройки — в `src/main/resources/application-dev.yml`.

```bash
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev        # со своей базой
./mvnw spring-boot:test-run -Dspring-boot.run.profiles=dev   # на Testcontainers
```

В IntelliJ IDEA: Run Configuration → Active profiles → `dev`.

В Docker — разовым контейнером вместо обычного `app`, лог идёт в терминал:

```bash
docker compose build app
docker compose stop app
docker compose run --rm --service-ports -e SPRING_PROFILES_ACTIVE=dev app
docker compose start app    # вернуть обычный режим после Ctrl+C
```

Профиль только для разработки: в проде, CI и `.env.example` его не включать.

Тесты (их же запускает CI на каждый push):

```bash
./mvnw verify
```

## Swagger и фронт

Swagger UI: `http://localhost:1616/swagger-ui.html`, контракт OpenAPI: `http://localhost:1616/v3/api-docs`.

Фронт (React + Vite) в `frontend/`. В Compose он собирается и раздаётся nginx; для разработки с горячей перезагрузкой нужен Node 20+ и запущенный бэкенд.

```bash
cd frontend
npm install
npm run dev                                       # http://localhost:5173, /api проксируется на localhost:1616
API_TARGET=http://localhost:8080 npm run dev      # если бэкенд на другом порту
```

Типы API генерируются из контракта. После изменения API обновить их (бэкенд запущен):

```bash
npm run api      # openapi.json и src/api/schema.d.ts
npm run build    # не соберётся, если фронт расходится с новым контрактом
```

## API

Все примеры ниже используют переменную с адресом:

```bash
API="http://localhost:1616/api/events"
```

### Создать событие — `POST /api/events`

Ответ `201 Created`, ссылка на событие в заголовке `Location`. Новое событие всегда `DRAFT`.

```bash
curl -s -X POST "$API" \
  -H 'Content-Type: application/json' \
  -d '{
    "title": "Джазовый вечер",
    "description": "Квартет и гости",
    "category": "CONCERT",
    "city": "Казань",
    "venueName": "Филармония",
    "startsAt": "2027-06-01T19:00:00+03:00",
    "durationMinutes": 120,
    "price": 1500.00,
    "capacity": 300
  }' | jq
```

Сохраните id, он понадобится дальше:

```bash
ID=$(curl -s -X POST "$API" -H 'Content-Type: application/json' \
  -d '{"title":"Лекция о космосе","category":"LECTURE","city":"Казань","venueName":"Планетарий","startsAt":"2027-07-01T18:00:00Z"}' \
  | jq -r .id)
```

Обязательные поля: `title` (3–150), `category` (`CONCERT`, `THEATRE`, `SPORT`, `LECTURE`), `city` (до 100), `venueName` (до 150), `startsAt` (в будущем, с часовым поясом). Необязательные: `description` (до 2000), `durationMinutes` (15–720), `price` (от 0, до 2 знаков после запятой, в рублях), `capacity` (1–100000).

### Карточка — `GET /api/events/{id}`

```bash
curl -s "$API/$ID" | jq
```

### Список — `GET /api/events`

Сортировка всегда по `startsAt`, ближайшие первыми. Без фильтра `status` черновики (`DRAFT`) не показываются.

```bash
curl -s "$API" | jq
curl -s -G "$API" --data-urlencode "city=казань" -d category=LECTURE -d page=0 -d size=10 | jq
curl -s "$API?status=DRAFT" | jq
curl -s "$API?from=2027-01-01T00:00:00Z&to=2027-12-31T23:59:59Z" | jq
```

Кириллицу в параметрах нужно кодировать: `curl -G --data-urlencode` делает это сам. Сырая кириллица в URL отклоняется сервером с 400.

Параметры: `city` (без учёта регистра и пробелов по краям), `category`, `status`, `from` и `to` (границы включаются), `page` (с 0, по умолчанию 0), `size` (1–50, по умолчанию 20).

### Изменить — `PATCH /api/events/{id}`

Меняются только присланные поля. В `PUBLISHED` можно менять только `description`, `price` и `capacity`, в `CANCELLED` ничего. Чтобы очистить `description`, пришлите `""`.

```bash
curl -s -X PATCH "$API/$ID" \
  -H 'Content-Type: application/json' \
  -d '{"price": 500, "capacity": 120}' | jq
```

### Опубликовать — `POST /api/events/{id}/publish`

Только из `DRAFT` и только если событие ещё не началось.

```bash
curl -s -X POST "$API/$ID/publish" | jq
```

### Отменить — `POST /api/events/{id}/cancel`

Из `DRAFT` или `PUBLISHED`. `CANCELLED` — конечный статус.

```bash
curl -s -X POST "$API/$ID/cancel" | jq
```

### Удалить — `DELETE /api/events/{id}`

Только `DRAFT`. Ответ `204 No Content`.

```bash
DRAFT_ID=$(curl -s -X POST "$API" -H 'Content-Type: application/json' \
  -d '{"title":"Черновик","category":"SPORT","city":"Казань","venueName":"Арена","startsAt":"2027-08-01T12:00:00Z"}' \
  | jq -r .id)
curl -s -o /dev/null -w "%{http_code}\n" -X DELETE "$API/$DRAFT_ID"
```

## Ошибки

Все ошибки в формате `ProblemDetail` (RFC 9457) с машинным кодом `errorCode`. Ошибки полей перечислены в `violations`.

```bash
curl -s -X POST "$API" -H 'Content-Type: application/json' \
  -d '{"title":"Джаз","category":"CONCERT","city":"Казань","venueName":"Филармония","startsAt":"2027-06-01T19:00:00Z","price":10.999}' | jq
```

```json
{
  "detail": "Validation failed for one or more fields",
  "status": 400,
  "title": "Bad Request",
  "errorCode": "VALIDATION_ERROR",
  "timestamp": "2026-12-13T11:44:39.692802001Z",
  "violations": [
    {
      "field": "price",
      "code": "Digits",
      "message": "numeric value out of bounds (<8 digits>.<2 digits> expected)"
    }
  ]
}
```

Основные коды: `400` — неверные данные или параметры, `404` — события нет, `409` — дубль, недопустимый переход статуса или изменение. Полный список `errorCode` — в [DECISIONS.md](DECISIONS.md#формат-ошибок).
