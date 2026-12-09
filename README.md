# Фабрика Опросников

Веб-приложение для автоматической генерации викторин из популярных тем Wikipedia и TMDB.

## Быстрый старт

```bash
npm install
cd server && npm install
cd ../client && npm install
cd ..
npm run db:setup
npm run dev
```

Откройте http://localhost:5173

## Архитектура

**Monorepo:**
- `/client` - React 18 + Vite + TypeScript + Tailwind + TanStack Query + react-spring
- `/server` - NestJS + Prisma 5 + SQLite

**Пайплайн генерации (6 этапов):**
1. **fetch** - Загрузка данных из Wikipedia/TMDB
2. **facts** - Извлечение фактов (годы, числа, категории, ссылки)
3. **generate** - 5 генераторов викторин
4. **media** - Валидация изображений
5. **validate** - Проверка корректности
6. **save** - Сохранение в БД

**5 типов викторин:**
1. **Выбор ответа** - Вопросы с годами/числами и дистракторами
2. **Угадай по картинке** - Изображение → название
3. **Правда или ложь** - Утверждения (сдвинутые годы/понятия)
4. **Что относится к теме** - Категории и связанные понятия
5. **Расставь по порядку** - Хронология или популярность

## Популярность

Формула: `min(100, round(log10(v+1) / log10(max+1) × 100)) × вес`

Сигналы:
- Wikipedia просмотры (вес 0.6, макс 1,000,000)
- TMDB популярность (вес 0.4, макс 1000)

Недоступные сигналы → перераспределение веса.

## API Endpoints

```
POST /api/topics/refresh
GET  /api/topics?kind=wiki|movie|tv
GET  /api/topics/:id
POST /api/topics/:id/generate
GET  /api/jobs/:id
POST /api/jobs/:id/retry
```

## Env Variables

```env
DATABASE_URL="file:./dev.db"
TMDB_API_KEY=
LLM_PROVIDER=none
BAN_WORDS="Заглавная_страница,Main_Page"
```

## Особенности

- ✅ Работает БЕЗ LLM ключей (шаблонная генерация)
- ✅ Retry с checkpoint после сбоя
- ✅ Real-time polling джобов (1s)
- ✅ Трассировка: тема → источник → факт → вопрос
- ✅ Gartic Phone дизайн (яркие цвета, анимации)
- ✅ Адаптивная сложность (1-3)

## Лицензии

Wikipedia: CC BY-SA 3.0
TMDB: API Terms
Fonts: Google Fonts (Titan One, Poppins)

Made with Claude Code 2026-12-09
