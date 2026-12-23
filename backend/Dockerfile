# ASP.NET Core 9 API — образ для docker-compose (деплой на VPS, стартовый тариф).
# Сборка: docker build -f backend/Dockerfile -t reflectionvector-api backend
# Контекст сборки — папка backend (см. docker-compose.yml).

FROM mcr.microsoft.com/dotnet/sdk:9.0-bookworm-slim AS build
WORKDIR /src

# Сначала проект и восстановление пакетов — слой кешируется между сборками.
COPY ReflectionVector.Api.csproj ./
RUN dotnet restore ReflectionVector.Api.csproj

COPY . ./
RUN dotnet publish ReflectionVector.Api.csproj -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:9.0-bookworm-slim AS runtime
WORKDIR /app

# Каталог данных (БД SQLite + загрузки) — в compose монтируется томом.
ENV ASPNETCORE_URLS=http://+:8080 \
    ASPNETCORE_ENVIRONMENT=Production \
    DOTNET_RUNNING_IN_CONTAINER=true \
    DOTNET_EnableDiagnostics=0 \
    App__DataDir=/app/App_Data
RUN mkdir -p /app/App_Data/uploads && chown -R app:app /app/App_Data

COPY --from=build --chown=app:app /app/publish ./

# Непривилегированный пользователь образа (UID 1654).
USER $APP_UID

EXPOSE 8080

ENTRYPOINT ["dotnet", "ReflectionVector.Api.dll"]
