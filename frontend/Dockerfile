# Сборка статики
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Режим демо запекается в сборку: off — только API, manual — демо по /?source=demo, on — демо по умолчанию
ARG VITE_DEMO=off
ENV VITE_DEMO=$VITE_DEMO
RUN npm run build

# Раздача статики и proxy /api на бэкенд; образ без root, слушает 8080
FROM nginxinc/nginx-unprivileged:1.31-alpine
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
