# Статическая сборка React + Nginx (SPA + обратный прокси на API).
# Сборка: docker build -f frontend/Dockerfile -t reflectionvector-web frontend

FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . ./
RUN npm run build

FROM nginx:stable-alpine AS runtime

# Конфиг nginx с нашим server-блоком (SPA fallback, /api и /uploads на API, gzip, кэш статики).
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Собранный фронтенд.
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
