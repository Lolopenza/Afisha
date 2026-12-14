# Карта интеграции
Сверены JSON на 1616 и openapi.json. Отличается servers. Vite и nginx проксируют /api. Типы генерируются openapi-typescript, запросы через openapi-fetch.

* Главная, каталог и поиск используют GET /api/events. city, category, status=PUBLISHED, from/to в ISO, page от 0, size до 50. Поиск по тексту, площадка, цена и сортировка доступны локально среди загруженных страниц. Категории CONCERT, THEATRE, SPORT, LECTURE. Часовой пояс Asia/Almaty, цена интерпретируется в KZT по заданию.
* Детали и избранное используют GET /api/events/{id}, UUID. Все поля ответа необязательны. Избранное хранит только идентификаторы на устройстве.
* /manage сохраняет существующий редактор. POST /api/events создаёт DRAFT с title, category, city, venueName, startsAt. PATCH /api/events/{id} частичный, DELETE только для DRAFT. POST с суффиксом /publish переводит будущий черновик в PUBLISHED, /cancel переводит черновик или публикацию в терминальный CANCELLED. Конфликты 409 требуют проверки данных. Ошибки Problem с violations.
* Авторизация, security schemes, сессии и билетные операции в спецификации отсутствуют. Редактор открыт, скрытие ссылки не защищает API.
