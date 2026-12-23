#!/usr/bin/env bash
# Обновление сайта на сервере (после git push с ПК):
#   cd /opt/reflectionvector && bash deploy/deploy.sh
#
# Подтягивает изменения из git (ветка main), пересобирает образы api и web и перезапускает
# только их. Том rv-data (SQLite-база + загрузки) не затрагивается; caddy не перезапускается.
# Откат на прошлую версию кода: git checkout <коммит> && bash deploy/deploy.sh
set -euo pipefail

cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  echo "ERROR: нет файла .env — скопируйте .env.example в .env и заполните (см. docs/deploy-hostkey.md)" >&2
  exit 1
fi

echo "> git pull"
git pull --ff-only

# --pull: берём свежие базовые образы (mcr.microsoft.com/dotnet/*, node, nginx) при пересборке.
echo "> docker compose build --pull api web"
docker compose build --pull api web

echo "> docker compose up -d api web"
docker compose up -d api web

echo "> Ожидание API..."
for i in $(seq 1 40); do
  if docker compose exec -T api bash -c ':> /dev/tcp/127.0.0.1/8080' 2>/dev/null; then
    echo "> API поднялся."
    break
  fi
  sleep 1
done

echo "> Проверка сайта через web-контейнер:"
docker compose exec -T web wget -qO- http://127.0.0.1/api/v1/site/settings >/dev/null && echo "  /api/v1/site/settings — OK"

echo "> Готово. Логи: docker compose logs -f --tail=50 api web caddy"
