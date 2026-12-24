# Вектор отражений / Reflection Vector — reflectionvector.ru

Профессиональный сайт группы: публичная часть на русском и английском, админка с одним аккаунтом, две формы обратной связи. Оформление — светлая основа с красным акцентом и красным логотипом ([docs/design-working.md](docs/design-working.md)).

## Структура

```
reflectionvector/
  backend/    ASP.NET Core 9 (net9.0) + EF Core + SQLite — API, формы, админка
  frontend/   React 18 + TypeScript + Vite — публичный сайт и админка
  deploy/     Caddyfile, скрипты backup.sh / restore.sh / deploy.sh
  docs/       решения, план, инструкция deploy-hostkey.md, описание дизайна design-working.md
  docker-compose.yml  production-стек: api + web + caddy
  .env.example        шаблон секретов и домена для деплоя
```

## Стек

| Слой | Технологии |
|---|---|
| Бэкенд | ASP.NET Core 9, EF Core 9, SQLite (файл на томе `rv-data`) |
| Фронтенд | React 18, TypeScript, Vite 5, React Router 6, TanStack Query 5 |
| Аутентификация | cookie-сессия (`rv.admin`), PBKDF2-хеш пароля, один админ-аккаунт |
| Прод-обвязка | Docker Compose: api + nginx (web) + Caddy (HTTPS Let's Encrypt) |

## Требования

- .NET SDK 9 (установлен: 9.0.318)
- Node.js 20+ (установлен: 24.x) и npm

## Запуск локально

Нужны два терминала.

**1. Бэкенд** (http://127.0.0.1:5080):

```powershell
cd backend
dotnet run
```

При первом старте создаётся `App_Data/reflectionvector.db` и единственный администратор **admin**. Пароль берётся из локального секретного файла `backend/appsettings.Development.json` (ключ `Admin:Password`; пример — `appsettings.Development.local.example.json`; файл в `.gitignore`), из user-secrets или из переменной окружения `REFLECTIONVECTOR_ADMIN_PASSWORD`. Если пароль не задан — генерируется временный и печатается в лог. **Для реального деплоя обязательно задайте свой пароль.**

> Пароль админа в репозиторий не коммитится. Создайте `backend/appsettings.Development.json` по образцу `backend/appsettings.Development.local.example.json` или задайте `REFLECTIONVECTOR_ADMIN_PASSWORD` в окружении.

**2. Фронтенд** (http://127.0.0.1:5173):

```powershell
cd frontend
npm install
npm run dev
```

Vite проксирует `/api` и `/uploads` на `http://localhost:5080` (меняется через `VITE_DEV_PROXY_TARGET` в `.env`).

## Адреса

- Публичные страницы: `/` `/about` `/music` `/video` `/gallery` `/news` `/concerts` `/band` `/contacts` `/order`
- Админка: `/admin` (логин `admin`)

## API (v1)

Публичные (без авторизации):

| Метод | Путь | Назначение |
|---|---|---|
| GET | `/api/v1/site/settings` | описание группы + контакты |
| GET | `/api/v1/site/concerts` | афиша |
| GET | `/api/v1/site/releases` | релизы с треками |
| GET | `/api/v1/site/news` | новости |
| GET | `/api/v1/site/media` | фото и видео |
| GET | `/api/v1/site/band` | состав группы |
| POST | `/api/v1/forms/orders` | форма заказа: `{ name, phone, comment?, website? }` |
| POST | `/api/v1/forms/messages` | форма обращения: `{ name, contact, body, website? }` |

Админ (cookie-сессия, policy `AdminOnly`):

| Метод | Путь | Назначение |
|---|---|---|
| POST | `/api/v1/admin/login` | вход: `{ userName, password }` |
| POST | `/api/v1/admin/logout` | выход |
| GET | `/api/v1/admin/me` | проверка входа |
| GET | `/api/v1/admin/orders` | список заказов |
| PATCH | `/api/v1/admin/orders/{id}/status` | статус заказа: `New` / `Processed` / `Done` / `Spam` |
| DELETE | `/api/v1/admin/orders/{id}` | удалить заказ |
| GET | `/api/v1/admin/messages` | список обращений |
| PATCH | `/api/v1/admin/messages/{id}/status` | статус обращения: `New` / `Answered` / `Done` / `Spam` |
| DELETE | `/api/v1/admin/messages/{id}` | удалить обращение |

Админ — контент сайта (`/api/v1/admin/content/*`, все методы `GET`/`POST`/`PUT`/`DELETE`):

| Ресурс | Путь | Примечание |
|---|---|---|
| Афиша | `/content/concerts` (`/{id}` — PUT/DELETE) | дата, площадка/город RU+EN, билеты, статус |
| Релизы | `/content/releases` | + GET/PUT/DELETE `/{id}` |
| Треки | `/content/releases/{releaseId}/tracks` (POST), `/content/tracks/{id}` (PUT/DELETE) | mp3-ссылка = URL из загрузчика |
| Новости | `/content/news` | + GET/PUT/DELETE `/{id}`, флаг публикации |
| Медиа | `/content/media` | фото (файл) или видео (файл / ссылка VK, RuTube, YouTube) |
| Состав | `/content/band` | имя, роль, био RU+EN, фото |
| Настройки | `/content/settings` (`GET`/`PUT`) | описание группы и контакты |
| Загрузка файлов | `POST /api/v1/admin/uploads` (multipart `file`) | вернёт `{ "url": "/uploads/…" }` |

**Загрузки** сохраняются в `backend/App_Data/uploads/` и отдаются по `/uploads/<guid>.<расширение>`. Допустимые типы: jpg/jpeg/png/webp/gif/svg, mp3/ogg/wav/m4a, mp4/webm, pdf; максимум 64 МБ. Файл сохраняется под случайным именем (исходное имя не используется).

### Редактирование контента в админке

Вход на `/admin` → вкладки: **Заказы**, **Обращения**, **Афиша**, **Релизы**, **Новости**, **Медиа**, **Состав**, **Настройки**.

- Записи создаются/редактируются формами; поля RU и EN заполняются отдельно (EN необязателен — если пусто, публичные страницы показывают RU).
- Файлы (лого, фото, обложки, mp3, видео) загружаются прямо в форме (кнопка «Загрузить файл») или вводом URL.
- Ссылки на площадки вводятся по одной на строку: `Название | https://ссылка`.
- Настройки: описание группы (RU/EN), телефон, почта, канал MAX, Telegram, ВКонтакте, Instagram, ссылки на площадки (YouTube, Диск и т.д.).

## Защита форм

- скрытое поле-ловушка `website` (бот молча получает `{ "id": 0 }`, запись не сохраняется);
- ограничение частоты: не более 5 отправок с одного IP за 10 минут (in-memory);
- серверная валидация: заказ — телефон (10–15 цифр), обращение — имя, контакт, сообщение (5000 символов).

> Сейчас уведомления на почту группы нет: заявки сохраняются в БД и видны в админке. Отправка писем — следующий этап (нужны SMTP-параметры хостинга).

## Деплой

Подготовлен под стартовый VPS (1 vCPU / 1 ГБ RAM / 40 ГБ SSD, например Hostkey `vm.pico`):

- `docker-compose.yml`: **api** (ASP.NET Core 9, порт 8080 внутри сети) + **web** (nginx + собранный React,
  проксирует `/api` и `/uploads`) + **caddy** (HTTPS, Let's Encrypt; наружу открыты только 80/443).
- Данные — SQLite и загрузки — в именованном томе `rv-data` (`/app/App_Data` внутри api), переживают пересборки.
- Видео и тяжёлое аудио **на сервере не храним**: ссылка на VK Видео / RuTube встраивается плеером.
- Секреты (`ADMIN_PASSWORD`) и домен (`DOMAIN`) — в `.env` на сервере (в git не попадает).
- Пароль администратора меняется в админке: «Настройки» → «Смена пароля администратора».

Полная пошаговая инструкция (DNS, Ubuntu, firewall, запуск, перенос данных, бэкапы, обновления) —
[docs/deploy-hostkey.md](docs/deploy-hostkey.md). Коротко: скопировать `.env.example` в `.env`,
заполнить `ADMIN_PASSWORD` и `DOMAIN`, затем `docker compose up -d --build`.

## Что ещё впереди

- Заполнить сайт реальными материалами группы (фото, описание, состав, аудио, видео, контакты) — в админке; логотип и светлая тема уже перенесены ([docs/design-working.md](docs/design-working.md)).
- Уведомления о заявках на почту группы (SMTP).
- SEO: meta, OpenGraph, sitemap, robots.
- Перенести локальную базу с контактами на сервер (см. раздел 6 инструкции деплоя).
