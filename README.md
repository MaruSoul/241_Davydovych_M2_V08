# Конференц-центр: React і Angular клієнти (Модуль 2, варіант 08)

Давидович К.Д., група АІ-241. Дисципліна «Веб-технології та веб-дизайн», семестр 2, модуль 2.

Два самостійні SPA однієї інформаційної системи:

| Модель API | Назва в інтерфейсі | Одиниця quantity |
|---|---|---|
| Category | Конференція | – |
| Resource | Майстер-клас конференції | місце учасника |
| Request | Реєстрація учасників | – |

Предметні поля `Resource.details`:

- `startsAt` – datetime, дата і час початку; API нормалізує до UTC (`2026-12-03T13:00:00.000Z`).
- `speakerName` – string, вигадане ім'я доповідача, 2–80 символів після trim.

Предметний запит варіанта: майстер-класи обраної конференції від заданого UTC-дня включно з місцями для N учасників, за зростанням ціни (`categoryId`, `dateFrom`, `minAvailable=N`, `sort=priceAsc`).

## Структура

```
api/             копія Starter_API 1.0 (server.mjs, CONTRACT.md, README_UA.md)
react-client/    React 19 + TypeScript + Redux Toolkit/RTK Query + React Router (Data Mode)
angular-client/  Angular 22 standalone + Signals/RxJS + Reactive Forms + HttpClient
docs/            протокол C01–C18, рішення, відповіді на запитання, обмеження
```

## Сервер

Використано готовий **Starter_API 1.0** з комплекту (без зовнішніх npm-залежностей). Контракт: `api/CONTRACT.md`.

```sh
cd api
node server.mjs --variant 8 --port 4000
```

Базова адреса: `http://127.0.0.1:4000/api`. Перевірка: `http://127.0.0.1:4000/api/meta` повертає `"variant": 8`, `"title": "Конференц центр"`.

Дані зберігаються **лише в пам'яті процесу API**. Перезавантаження сторінки клієнта їх не очищує; після зупинки й нового запуску API або явного `POST /api/_demo/reset` (з `X-Demo-Role: editor`) відновлюється початковий seed: 3 конференції, 24 майстер-класи, 8 реєстрацій.

## Запуск (3 окремі процеси)

Потрібен Node.js `^22.22.3` або `>=24.15.0` (рекомендовано 24.x). Встановлення виконується строго за lock-файлами.

| Процес | Команди | Адреса |
|---|---|---|
| API | `cd api && node server.mjs --variant 8 --port 4000` | http://127.0.0.1:4000/api |
| React | `cd react-client && npm ci && npm run dev` | http://localhost:5173 |
| Angular | `cd angular-client && npm ci && npm start` | http://localhost:4200 |

## Конфігурація адреси API

- React: `react-client/src/shared/config/env.ts`, змінна `VITE_API_BASE_URL` (приклад у `react-client/.env.example`).
- Angular: `angular-client/src/environments/environment.ts`, поле `apiBaseUrl`, впроваджується через токен `API_BASE_URL`.

Секретів, токенів і реальних персональних даних у конфігурації немає.

## Збірка і перевірки

| Клієнт | Перевірки | Production build |
|---|---|---|
| React | `npm test` (Vitest + React Testing Library): 6 файлів, 13 тестів | `npm run build` → окремий chunk `adminEntry-*.js` |
| Angular | `npm test` (Angular CLI unit-test, Vitest): 6 файлів, 15 тестів | `npm run build` → lazy chunk `admin-routes` |

Перевірки не потребують запущеного API: HTTP підміняється (`vi.stubGlobal('fetch')` у React, `HttpTestingController` в Angular). Готовий `api/test_api.mjs` перевіряє лише навчальний API і до 6+6 власних перевірок не входить.

| Код | React | Angular |
|---|---|---|
| T01 чисті обчислення / Signals | `shared/lib/money.test.ts` (сума, гривні→копійки, selector добірки) | `features/catalog/selection.store.spec.ts` (SelectionStore, computed, сума) |
| T02 переходи / validators | `features/requests/registrationWizard.test.ts` (useReducer майстра, ключ наміру) | `features/admin/resource-validators.spec.ts` (FormArray тегів, speakerName, ціна, priceRange) |
| T03 кеш / HTTP | `features/requests/cacheInvalidation.test.tsx` (інвалідація після mutation) | `core/http/interceptors.spec.ts` (Idempotency-Key, X-Demo-Role, ApiProblem, runtime DTO) |
| T04 форма й помилки | `features/admin/EditResourcePage.test.tsx` (межі полів, 409 без втрати введення) | `features/admin/admin.guards.spec.ts` (canMatch ролі, canDeactivate) |
| T05 маршрути / query | `features/catalog/catalogParams.test.ts` | `features/catalog/routing.spec.ts` (resolver, 404, query) |
| T06 гонка запитів | `features/catalog/CatalogPage.race.test.tsx` | `features/catalog/catalog-page.spec.ts` (switchMap скасовує запит) |

## Reset даних і перевірочні параметри

- Повернути seed: перезапустити API або `curl -X POST -H "X-Demo-Role: editor" http://127.0.0.1:4000/api/_demo/reset`.
- Лише в режимі розробки (`npm run dev` / `npm start`) каталог обох клієнтів передає в API `fail=500` і `delayMs=…` з адреси, наприклад `http://localhost:5173/catalog?fail=500`. Це засіб перевірки C05/C06, а не звичайне посилання; у production build цих параметрів немає.

## Маршрути React

| Маршрут | Екран |
|---|---|
| `/` | Огляд: підсумки, швидкий перехід до предметного запиту |
| `/catalog` | Каталог: пошук, конференція, UTC-день, N учасників, ціна, доповідач, сортування, сторінки (усе в URL) |
| `/catalog/:resourceId` | Майстер-клас: повні дані, `startsAt` (UTC і київський час), `speakerName`, теги, залишок |
| `/catalog/:resourceId/register` | Майстер реєстрації учасників (`useReducer`): введення → підтвердження → результат |
| `/requests` | Реєстрації: фільтр Active/Cancelled у URL, контрольоване скасування |
| `/requests/:requestId` | Деталі реєстрації: зафіксована ціна місця, сума від API, статус, посилання на майстер-клас |
| `/admin/resources/new` | Створення майстер-класу (lazy chunk, лише демо-роль «Редактор») |
| `/admin/resources/:resourceId/edit` | Редагування з `expectedVersion`, обробка 409, архівування |
| `*` | 404 з посиланнями повернення |

Адмін-область завантажується ліниво: у `npm run build` видно окремий файл `dist/assets/adminEntry-*.js`.

Параметри каталогу в URL: `q`, `categoryId`, `dateFrom` (YYYY-MM-DD, UTC-день), `minAvailable` (N), `minPrice`/`maxPrice` (цілі гривні; в API передаються копійками), `speaker` (→ `field=speakerName&value=…`), `sort`, `page`. Нормалізація: `react-client/src/features/catalog/catalogParams.ts`.

## Маршрути Angular

| Маршрут | Екран |
|---|---|
| `/` | Огляд: підсумки, перехід до предметного запиту |
| `/catalog` | Каталог: пошук (RxJS debounceTime → distinctUntilChanged → switchMap), фільтри в queryParams |
| `/catalog/:resourceId` | Майстер-клас через `resourceResolver`, стани «не знайдено» та «помилка з повтором» |
| `/catalog/:resourceId/register` | Майстер реєстрації на Reactive Forms; підтвердження через `exhaustMap` |
| `/requests`, `/requests/:requestId` | Реєстрації: фільтр статусу в queryParams, деталі, скасування |
| `/admin/resources/new`, `/admin/resources/:resourceId/edit` | Lazy `loadChildren` (chunk `admin-routes`), `canMatch` за демо-роллю, `canDeactivate` для незбереженої форми, FormArray тегів, 409 |
| `**` | 404 |

HTTP-ланцюжок Angular: `demoRoleInterceptor` (додає `X-Demo-Role: editor` до змін `/resources`, якщо обрано роль «Редактор») → `apiErrorInterceptor` (будь-яку помилку перетворює на `ApiProblem` з `status`, `code`, `message`, `fields`).

## Версії

| Інструмент | Версія |
|---|---|
| Node.js | 24.22.3 |
| npm | 11.19.1 |
| React | 19.3.1 |
| React Router | 8.5.3 |
| Redux Toolkit | 2.15.0 |
| Vite | 8.3.8 |
| TypeScript (React) | 7.0.2 |
| Angular / Angular CLI | 22.3.0 |
| TypeScript (Angular) | 6.0.3 |
| RxJS | 7.8.2 |
| Vitest (обидва клієнти) | 5.1.2 |
| Браузер | Firefox (macOS) |
