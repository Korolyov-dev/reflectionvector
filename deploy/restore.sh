#!/usr/bin/env bash
# Восстановление данных сайта из резервной копии, сделанной deploy/backup.sh.
#
#   bash deploy/restore.sh backups/2026-12-24_010203
#
# Остановит api и web, заменит содержимое тома rv-data и запустит сервисы обратно.
# ВНИМАНИЕ: текущие данные в томе будут удалены. Используйте осознанно.
set -euo pipefail

cd "$(dirname "$0")/.."

SRC="${1:-}"
if [ -z "$SRC" ] || [ ! -f "$SRC/rv-data.tar.gz" ]; then
  echo "Usage: bash deploy/restore.sh <каталог-с-rv-data.tar.gz>" >&2
  exit 1
fi
SRC="$(cd "$SRC" && pwd)"

VOLUME="$(docker volume ls --format '{{.Name}}' | grep -E '(^|_)rv-data$' | head -n 1 || true)"
if [ -z "$VOLUME" ]; then
  echo "ERROR: Docker volume rv-data не найден" >&2
  exit 1
fi

echo "> Останавливаю api и web..."
docker compose stop api web >/dev/null || true

echo "> Восстанавливаю $SRC/rv-data.tar.gz в том $VOLUME ..."
docker run --rm \
  -v "$VOLUME:/data" \
  -v "$SRC:/backup:ro" \
  alpine:3 sh -c 'rm -rf /data/* /data/.[!.]* /data/..?* 2>/dev/null || true; tar xzf /backup/rv-data.tar.gz -C /data'

echo "> Запускаю сервисы..."
docker compose start api web >/dev/null
echo "> Восстановлено. Проверьте: docker compose logs --tail=20 api"
