#!/usr/bin/env bash
# Резервная копия данных сайта (SQLite-база + загруженные файлы) из тома rv-data.
#
# Запуск на сервере из корня репозитория:
#   bash deploy/backup.sh                      # копия в ./backups/YYYY-MM-DD_HHMMSS/
#   BACKUP_DIR=/mnt/backups bash deploy/backup.sh
#
# На время копии сервис api останавливается на несколько секунд — так копия SQLite
# получается согласованной (файлы базы + WAL + загрузки копируются разом, без записи в процессе).
# После копирования api запускается обратно. На VPS используется образ alpine (тянется с Docker Hub).
set -euo pipefail

cd "$(dirname "$0")/.."

STAMP="$(date +%Y-%m-%d_%H%M%S)"
BACKUP_DIR="${BACKUP_DIR:-$PWD/backups}"
DEST="$BACKUP_DIR/$STAMP"
VOLUME="$(docker volume ls --format '{{.Name}}' | grep -E '(^|_)rv-data$' | head -n 1 || true)"

if [ -z "$VOLUME" ]; then
  echo "ERROR: Docker volume rv-data не найден — сначала запустите docker compose up -d" >&2
  exit 1
fi

mkdir -p "$DEST"
echo "> Docker volume: $VOLUME"
echo "> Backup destination: $DEST"

WAS_RUNNING=0
if docker compose ps --status running --services | grep -qx api; then
  WAS_RUNNING=1
  echo "> Останавливаю api и web на время копии (несколько секунд)..."
  docker compose stop api web >/dev/null
fi

restore_services() {
  if [ "$WAS_RUNNING" = "1" ]; then
    echo "> Запускаю api и web обратно..."
    docker compose start api web >/dev/null
  fi
}
trap restore_services EXIT

docker run --rm \
  -v "$VOLUME:/data:ro" \
  -v "$DEST:/backup" \
  alpine:3 sh -c 'tar czf /backup/rv-data.tar.gz -C /data .'

echo "> Готово: $DEST/rv-data.tar.gz ($(du -h "$DEST/rv-data.tar.gz" | cut -f1))"
echo "> Скопируйте каталог копии себе на ПК — бэкап на том же сервере от его потери не спасёт."
