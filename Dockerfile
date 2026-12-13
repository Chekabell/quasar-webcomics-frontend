# Собираем SPA и кладём в nginx.
# Запуск целиком: podman compose -f go-webcomics-back/container-compose.yml up -d --build

FROM docker.io/library/node:22-alpine AS build

WORKDIR /app

# postinstall из package.json запускает `quasar prepare`, поэтому конфиг,
# точка входа и src должны быть в образе ДО `npm ci`.
COPY package.json package-lock.json quasar.config.ts index.html tsconfig.json postcss.config.js ./
COPY src ./src
COPY public ./public

# network-timeout на случай медленного npm; --no-audit ускоряет установку.
RUN npm ci --no-audit --no-fund

COPY . .

# Путь к API задаёт compose (по умолчанию — относительный /api).
ARG VITE_API_URL=/api
ENV VITE_API_URL=${VITE_API_URL}

RUN npx quasar build -m spa

FROM docker.io/library/nginx:1.29-alpine

COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/spa /usr/share/nginx/html

# Шаблон nginx подставляет API_UPSTREAM из окружения контейнера.
ENV API_UPSTREAM=http://api:8080

EXPOSE 80
