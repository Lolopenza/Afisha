# --- Этап 1: сборка .jar ---
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /app

# Сначала копируем только файлы зависимостей — Docker закэширует этот слой
COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN chmod +x mvnw && ./mvnw dependency:go-offline -B

# Теперь копируем исходники и собираем jar
COPY src src
RUN ./mvnw package -DskipTests -B

# --- Этап 2: финальный образ для запуска ---
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Запускаем не от root ради безопасности
RUN addgroup -S app && adduser -S app -G app
USER app

# Забираем только готовый jar из первого этапа
COPY --from=build /app/target/*.jar app.jar

# Документируем порт (реальный проброс задаётся при запуске или в compose)
EXPOSE 1616

# Exec-форма (массивом), чтобы JVM корректно получала SIGTERM при остановке
ENTRYPOINT ["java", "-jar", "app.jar"]