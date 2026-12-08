# Lemon Code

Интерактивная карта тем по JavaScript, TypeScript, алгоритмам и структурам данных + локальная лаборатория задач на базе Angular 18, NestJS и PostgreSQL 18 (`lemon_code_db`).

## Структура репозитория

- `src/` — Angular 18 frontend (`Roadmap тем`, `Граф знаний` на SVG, `Список задач`, логи и хроника).
- `server/` — локальный NestJS API (`:3070`) с подключением к PostgreSQL 18 (`lemon_code_db`) и автоматическим fallback на `.lemon/*.json`.
- `practice/` — тематическая коллекция задач и Jest-тестов (8 кластеров, 51 тема), собранная из `js-practice`, `project-examples/async-challenges` и `js-algorithms`:
  - `clusters/<cluster>/_cluster.json` — метаданные и описание кластера, `prerequisites`.
  - `clusters/<cluster>/<topic>/_topic.json` — метаданные и описание изучаемой темы, `keyConcepts`, `prerequisites`.
  - `.lemon/tasks.json` и `.lemon/results.json` — автоматически генерируемые спецификация и отчёт тестов.

## Настройка локальной PostgreSQL базы (`lemon_code_db`)

1. Проверьте креды в `server/.env` (образец в `server/.env.example`):
   ```env
   DATABASE_URL=postgresql://postgres:<ваш_пароль>@127.0.0.1:5432/lemon_code_db
   PORT=3070
   ```
2. Создайте базу данных и таблицы:
   ```bash
   npm run db:init
   ```
   *(Либо вручную выполните `CREATE DATABASE lemon_code_db;` и примените `server/db/init.sql`.)*

## Работа с тестами по JS (`practice/`)

```bash
npm run practice:generate   # пересобрать .lemon/tasks.json из структуры папок clusters/
npm run practice:check      # прогнать Jest (53 test suites) и обновить .lemon/results.json
```

## Запуск

```bash
# Терминал 1: Backend API (:3070)
npm run start:api

# Терминал 2: Angular Frontend (:4200, proxy -> :3070)
npm start
```

## Сборка

```bash
npm run build:api
npm run build
```
