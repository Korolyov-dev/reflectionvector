# Деплой на VPS Hostkey (стартовый тариф)

Пошаговая инструкция: от покупки сервера до работающего `https://reflectionvector.ru`.

Цель — самый дешёвый тариф (например, **vm.pico: 1 vCPU / 1 ГБ RAM / 40 ГБ SSD**, ~490 ₽/мес).
Сайт работает в трёх контейнерах: `api` (ASP.NET Core 9) + `web` (Nginx + React) + `caddy` (HTTPS).
База — **SQLite** на дисковом томе `rv-data`, рядом лежат загруженные файлы (фото, обложки).
Видео и тяжёлое аудио **не храним на сервере** — вставляем ссылками на ВК Видео / RuTube.

> Если у вас меньше опыта с Linux — проще всего пройти эту инструкцию по шагам и выполнять
> команды копированием. Все команды в блоках `bash` выполняются на сервере (после `ssh root@IP`),
> в блоках `powershell` — у вас на компьютере.

## 0. Что понадобится заранее

- Сервер VPS с **Ubuntu 24.04** (или 26.04) — ОС выбирается в панели Hostkey при заказе.
- Логин `root` и пароль или SSH-ключ (Hostkey присылает их после создания сервера).
- Домен `reflectionvector.ru`, зарегистрированный (например, на SpaceWeb), и доступ к его DNS.
- Секретный пароль администратора (не `admin123`) — придумайте длинный, храните в менеджере паролей.
- На ПК: терминал PowerShell (в Windows есть «Windows Terminal» / «PowerShell»).

## 1. DNS домена

В панели управления доменом (SpaceWeb → DNS-зона) добавьте записи:

| Тип | Имя | Значение |
|---|---|---|
| A | `@` (или пусто) | IP-адрес сервера из панели Hostkey |
| A | `www` | тот же IP |

Проверка с ПК (подставьте реальный IP):

```powershell
nslookup reflectionvector.ru 8.8.8.8
```

В ответе должен быть ваш IP VPS. Без этого Caddy не сможет выпустить SSL-сертификат.

## 2. Подключение к серверу и подготовка Ubuntu

```powershell
ssh root@IP_СЕРВЕРА
```

Подтвердите отпечаток ключа (`yes`), введите пароль. Дальше команды выполняются на сервере:

```bash
apt update && apt upgrade -y
apt install -y git curl ca-certificates

# Docker Engine + plugin docker compose (официальный скрипт Docker)
curl -fsSL https://get.docker.com | sh

# Проверка
docker --version
docker compose version
```

На стартовом тарифе 1 ГБ RAM — этого хватает для трёх контейнеров; на всякий случай добавим swap:

```bash
fallocate -l 1G /swapfile
chmod 600 /swapfile
mkswap /swapfile
swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```

Простой firewall:

```bash
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable
```

## 3. Код и настройки

```bash
mkdir -p /opt && cd /opt
git clone https://github.com/Korolyov-dev/reflectionvector.git
cd reflectionvector

cp .env.example .env
nano .env
```

В `.env` укажите (Ctrl+O, Enter — сохранить, Ctrl+X — выйти):

```env
ADMIN_PASSWORD=ваш-длинный-секретный-пароль
DOMAIN=reflectionvector.ru www.reflectionvector.ru
ACME_EMAIL=reflectionvector@yandex.ru
```

> `ADMIN_PASSWORD` сработает только при **первом** создании базы. Если позже поменять его в `.env`,
> пароль админа в базе не изменится (он хранится в БД в виде хеша).
> Менять пароль нужно в админке: «Настройки» → «Смена пароля администратора».

## 4. Запуск стека

```bash
docker compose up -d --build
```

Первая сборка занимает несколько минут (скачиваются образы .NET SDK, Node, nginx, Caddy).
Проверьте статусы и логи:

```bash
docker compose ps
docker compose logs -f --tail=50      # Ctrl+C — выйти из логов
```

`caddy` может показать ожидание сертификата — это нормально, если DNS уже указывает на сервер:
сертификат Let's Encrypt будет получен автоматически в течение минуты.

Проверка с ПК:

```powershell
curl.exe -I https://reflectionvector.ru
curl.exe https://reflectionvector.ru/api/v1/site/settings
```

Должны прийти HTTP 200 и JSON с настройками.

## 5. Первый вход в админку и контент

1. Откройте `https://reflectionvector.ru/admin`, войдите: логин `admin`, пароль — из `ADMIN_PASSWORD`.
2. Вкладка **Настройки** — заполните описание группы, телефон, почту, ВК, Instagram, MAX, Telegram.
3. Вкладки **Афиша / Релизы / Новости / Медиа / Состав** — наполните контент.
4. Для видео используйте **Медиа → Добавить медиа → Тип «Видео» → «Внешняя ссылка»**:
   вставьте ссылку на ролик **VK Видео** (или RuTube). Файл на сервер загружать не нужно —
   плеер встроится сам. Если вместо этого загрузить mp4 на сервер, он займёт диск и трафик.
5. Для аудио — ссылки на площадки в «Ссылках на площадки» релиза (ВК Музыка и т.д.).

Сразу после входа смените пароль: **Настройки → Смена пароля администратора**.

## 6. Перенос локальных данных (контакты и будущий контент)

Если вы уже заполняли что-то локально (сейчас — контакты и описание), можно перенести базу
на сервер, чтобы не вводить заново.

**С ПК (PowerShell, из корня проекта):**

```powershell
scp backend\App_Data\reflectionvector.db root@IP_СЕРВЕРА:/opt/reflectionvector/seed.db
```

**На сервере:**

```bash
cd /opt/reflectionvector
docker compose stop api
docker run --rm \
  -v "$(docker volume ls --format '{{.Name}}' | grep rv-data$ | head -n1):/data" \
  -v "$PWD:/src:ro" \
  alpine:3 sh -c 'cp /src/seed.db /data/reflectionvector.db'
docker compose start api
rm seed.db
```

После переноса пароль админа остаётся тем, что был в базе (локально это `admin123`).
**Обязательно смените его** в админке: «Настройки» → «Смена пароля администратора».

## 7. Резервные копии

```bash
cd /opt/reflectionvector
bash deploy/backup.sh
```

Создаст `backups/YYYY-MM-DD_HHMMSS/rv-data.tar.gz` (база + загрузки). На время копии сайт
недоступен несколько секунд — это приемлемо для группы. Копии **обязательно уносить с сервера**:

```powershell
scp root@IP_СЕРВЕРА:/opt/reflectionvector/backups/2026-*/*.tar.gz D:\backups\
```

Еженедельная копия по cron (воскресенье 04:00):

```bash
crontab -e
# добавить строку:
0 4 * * 0 cd /opt/reflectionvector && bash deploy/backup.sh >> backups.log 2>&1
```

Восстановление (текущие данные тома заменяются):

```bash
bash deploy/restore.sh backups/2026-12-24_010203
```

## 8. Эксплуатация

**Обновление сайта** после `git push` с ПК:

```bash
cd /opt/reflectionvector
bash deploy/deploy.sh
```

**Логи и статус:**

```bash
docker compose ps
docker compose logs --tail=100 api
docker compose logs --tail=100 caddy
```

**Проверка памяти на 1 ГБ:**

```bash
free -m
docker stats --no-stream
```

Обычно `api` занимает ~100–150 МБ, `web` — 5–15 МБ, `caddy` — 15–30 МБ.

## 9. Если что-то не так

| Симптом | Причина / решение |
|---|---|
| Caddy не получает сертификат | DNS A-запись не указывает на IP; порты 80/443 закрыты firewall; домен привязан к другому хостингу |
| `docker compose up` ругается на `ADMIN_PASSWORD` | Файл `.env` отсутствует или переменная пустая |
| 502 Bad Gateway на `/api` | `api` не запустился: `docker compose logs api` (часто — ОЗУ или права на том) |
| Страницы открываются, но API пуст | Проверьте `docker compose ps`, что `api` и `web` запущены |
| Не загружаются файлы | Лимиты: nginx `client_max_body_size 70m`, API 64 МБ; смотрите `docker compose logs web` |
| Домен `www` не открывается | Добавьте `www.reflectionvector.ru` в `DOMAIN` в `.env`, затем `docker compose up -d caddy` |
| Хочу вернуть прошлую версию | `git log --oneline`, `git checkout <коммит>`, `bash deploy/deploy.sh` (данные в томе не трогаются) |

## Как устроен стек

```
Интернет → Caddy :443 (HTTPS, Let's Encrypt)
               │  reverse_proxy web:80
               ▼
            web (Nginx) — статический React (SPA fallback), проксирует /api и /uploads
               │  http://api:8080
               ▼
            api (ASP.NET Core 9) — REST API, админка, SQLite
               │
               ▼
        том rv-data → /app/App_Data/reflectionvector.db + uploads/
```

- Снаружи открыты только 80/443 (Caddy). `api` и `web` доступны только внутри сети Docker.
- Все секреты — в `.env` на сервере (не коммитится).
- Логи — в stdout контейнеров (`docker compose logs`), на диск не копятся.
- `deploy/backup.sh` и `deploy/deploy.sh` используют образ `alpine` (тянется с Docker Hub).
