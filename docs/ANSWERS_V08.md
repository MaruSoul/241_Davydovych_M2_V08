# Відповіді на 10 запитань картки варіанта 08

Шляхи вказано від кореня проєкту. `R` – React-клієнт, `A` – Angular-клієнт.

## React

### V08-R1. Context, createSlice і RTK Query: хто за що відповідає?

У моєму проєкті три види стану мають трьох різних власників. `UiSettingsContext` тримає лише налаштування інтерфейсу: тему і демо-роль, які потрібні багатьом компонентам, але не є даними предметної області. `selectionSlice` (createSlice) тримає клієнтський стан «Моя добірка», причому тільки масив ID майстер-класів. Усе, що прийшло з API (каталог, майстер-клас, реєстрації, summary), живе в кеші RTK Query, а ключем запису є endpoint разом з аргументами. Жоден query не залежить від контексту, тому зміна теми чи ролі перемальовує шапку, але не створює новий ключ кешу й не дублює каталог. Друга копія каталогу в Context чи Redux розійшлася б із кешем після першої реєстрації: там лишився б старий `available`.

- Код: `react-client/src/app/UiSettingsContext.tsx:UiSettingsProvider`, `react-client/src/features/catalog/selectionSlice.ts:selectionSlice`, `react-client/src/shared/api/apiSlice.ts:api`.
- Приклад: додаю `res-03` у добірку й перемикаю тему на темну. У Network немає нового `GET /resources`, на огляді «Моя добірка (1)» з тим самим залишком, бо картка читає ресурс із кешу RTK Query за ID.

### V08-R2. Як обчислюється попередня вартість і чому не через useEffect?

Попередня сума – похідне значення від двох джерел: `priceMinor` майстер-класу з RTK Query і введеної кількості з `useReducer` майстра. Тому вона обчислюється прямо під час render чистою функцією `previewTotalMinor(priceMinor, quantity)`, у цілих копійках і з `null` для невалідної кількості. Копія суми в state через `useEffect` дала б зайвий render, один кадр із застарілою сумою і ризик забути оновити її при зміні ціни. Попередня сума лише допомагає користувачу. `totalMinor` у відповіді API – остаточна сума, яку сервер порахував із **зафіксованою** в момент створення `unitPriceMinor`. Вона не зміниться, навіть якщо ціну майстер-класу потім відредагують.

- Код: `react-client/src/shared/lib/money.ts:previewTotalMinor`, `react-client/src/features/requests/NewRequestPage.tsx:NewRequestPage` (змінна `preview`), перевірка R-T01 у `money.test.ts`.
- Приклад: `res-18`, ціна 638,00 грн, вводжу 4 → «Попередня сума: 2 552,00 грн». Ввожу `0` → «–» без NaN. Після підтвердження `req-000009` має `unitPriceMinor` 63800 і `totalMinor` 255200 від API.

### V08-R3. Конференція, дата початку й N у URL: де нормалізація?

Каталог не тримає фільтри у власному state: джерело істини – `useSearchParams`. Під час render `parseCatalogSearch` перетворює рядки URL на типізовані `CatalogFilters` і відкидає некоректні значення з поясненням: неіснуючу дату 30.02, N ≤ 0, мінімальну ціну, більшу за максимальну, невідоме сортування. `toResourceListArgs` переводить їх у параметри API: ціни з гривень у копійки, доповідача в `field=speakerName&value=…`. Новий фільтр через `applyFilterPatch` скидає `page` на 1. `dateFrom` – саме UTC-день, а час сеансу показано в картці окремо. Оскільки стан повністю в адресі, скопійоване посилання і Back/Forward відтворюють той самий запит.

- Код: `react-client/src/features/catalog/catalogParams.ts:parseCatalogSearch / toResourceListArgs / applyFilterPatch`, `CatalogPage.tsx:CatalogPage`, перевірка R-T05.
- Приклад: `/catalog?categoryId=cat-01&dateFrom=2026-12-03&minAvailable=2&sort=priceAsc` → «Знайдено: 5» за зростанням ціни. Міняю сортування, натискаю Back → знову `priceAsc` у URL і в селекті.

### V08-R4. Два редактори, стара version і 409

Редактор пам'ятає базову version, яку бачив користувач, і надсилає її в PATCH як `expectedVersion`. Якщо перший редактор уже змінив `details.speakerName`, сервер відповідає 409 `VERSION_CONFLICT`. Мій клієнт не повторює запит сам. Він перечитує ресурс, лишає введення у формі й показує таблицю «Ваше значення / На сервері зараз» тільки для полів, що відрізняються. Сліпий повтор з новою version відправив би **всю** мою форму, зокрема старого доповідача, і мовчки стер би чужу зміну. Тому наступний PATCH іде лише після свідомої дії «Залишити мої значення» або «Взяти версію з сервера».

- Код: `react-client/src/features/admin/EditResourcePage.tsx:EditResourceForm.submit / keepMine / takeServer`, `resourceFormModel.ts:diffDrafts`, перевірка R-T04 у `EditResourcePage.test.tsx`.
- Приклад: `res-25`, вкладка A зберігає доповідача «Олег Перший» (version 2). Вкладка B змінює назву → 409, у таблиці рядки «Назва» і «Доповідач». Після «Залишити мої значення» PATCH іде з `expectedVersion: 2` і дає version 3.

### V08-R5. Підпис доповідача, межі довжини й HTML як текст

Картка не показує `details.speakerName` напряму. Функція `speakerLabel` нормалізує пробіли й повертає «Доповідача не вказано» для порожнього чи нерядкового значення, тож пошкоджений DTO не ламає картку. Межу 2–80 символів після trim перевіряє `validateSpeakerName`, та сама межа, що й у `meta` API. Редактор показує лічильник `n/80` і текст помилки біля поля. Підпис рендериться як звичайний текстовий вузол JSX `{…}`, а React екранує його, тому `<b>` виводиться символами, а не жирним шрифтом. `dangerouslySetInnerHTML` у проєкті не використовується.

- Код: `react-client/src/features/catalog/resourceView.ts:speakerLabel / validateSpeakerName`, `ResourceCard.tsx:ResourceCard`, `admin/ResourceForm.tsx` (лічильник і помилка).
- Приклад: доповідач `<b>Олег</b> Тестовий` → на `/catalog/res-25` видно саме ці символи. 81 символ → «Ім'я доповідача: не більше 80 символів (зараз 81)», PATCH не надсилається (R-T04).

## Angular

### V08-A1. Шлях даних від API-сервісу до картки; DI і повідомлення від дочірнього компонента

`ConferenceApiService` отримує `HttpClient` і токен `API_BASE_URL` через `inject()`. Це DI: у тестах я підміняю HTTP на `HttpTestingController`. `CatalogPage` перетворює `queryParamMap` на параметри, викликає `getResources` через `switchMap` і тримає результат у сигналі `results` (`toSignal` + `toLoadState`). Шаблон передає кожен ресурс у презентаційну `ResourceCard` через `input.required<Resource>()`, а картка через `computed` формує підпис `speakerLabel(details)`. Дочірні компоненти не змінюють батьківський об'єкт: `CancelRequestButton` після успішного скасування лише випромінює `output` `cancelled`, а `RequestsPage` у відповідь робить `reload$.next()` і читає свіжі дані з API. Редагування майстер-класу відбувається в окремому редакторі з власною формою, а не мутацією об'єкта картки.

- Код: `angular-client/src/app/core/api/conference-api.service.ts:ConferenceApiService`, `features/catalog/catalog-page.ts:CatalogPage.results`, `features/catalog/resource-card.ts:ResourceCard`, `features/requests/cancel-request-button.ts:cancelled`.
- Приклад: «Скасувати реєстрацію» → `POST /requests/req-000001/cancel` → `cancelled.emit` → у таблиці перечитаний список, рядок зник із фільтра «Активні».

### V08-A2. debounceTime, distinctUntilChanged і switchMap у пошуку

`search.valueChanges` проходить `map(trim)` → `debounceTime(350)` → `distinctUntilChanged()` і лише тоді записує `q` в URL. `debounceTime` чекає паузу в друку, тому замість запиту на кожну літеру йде один. `distinctUntilChanged` не повторює навігацію, якщо значення після trim не змінилося. Далі `queryParamMap` → `switchMap` → `getResources`: нові параметри відписують попередній HTTP, і HttpClient його скасовує. Одного debounce недостатньо, бо він обмежує лише **початок** запитів, а не порядок відповідей: якщо пауза настала двічі, а перший запит повільніший, без `switchMap` його відповідь прийшла б останньою і перезаписала актуальний результат.

- Код: `angular-client/src/app/features/catalog/catalog-page.ts` (конструктор: ланцюжок `search.valueChanges`; поле `results`: `switchMap`), перевірка A-T06 у `catalog-page.spec.ts`.
- Приклад: у A-T06 запит `q=Web` «зависає», переходжу на `q=Data`. Перший запит має `cancelled === true`, на екрані «Data Forum 03», «Знайдено: 1», а «Web Forum» немає.

### V08-A3. Disabled version: form.value проти getRawValue і DTO

У редакторі є службовий контрол `version`, створений як `{ value, disabled: true }`. Disabled-контроли Angular виключає з `form.value` і з валідації, але `getRawValue()` повертає їх. Тому `expectedVersion` для PATCH я беру саме з `form.getRawValue().version`. Тіло DTO при цьому не є «всією формою». `currentDraft()` явно відкидає `version`, а `draftToBody` збирає лише поля контракту (`title`, `description`, `categoryId`, `priceMinor` у копійках, `available`, `tags` після trim, `details`). Службові й UI-поля (лічильники, підказки) на сервер не потрапляють, а `expectedVersion` додає `updateResource` окремим аргументом.

- Код: `angular-client/src/app/features/admin/resource-editor.ts:form.controls.version / save / currentDraft`, `resource-form-model.ts:draftToBody`, `core/api/conference-api.service.ts:updateResource`.
- Приклад: `/admin/resources/res-02/edit`, version 1. `form.value` не містить `version`, `getRawValue().version === 1`. Тіло PATCH: `{ title, …, details, expectedVersion: 1 }`, без зайвих полів (перевірка A-T03 для `expectedVersion`).

### V08-A4. Resolver сторінки майстер-класу

Маршрут `catalog/:resourceId` має `resolve: { load: resourceResolver }`. До активації сторінки потрібен сам майстер-клас: без нього не можна показати ні ціну, ні залишок, ні кнопку реєстрації, тож пряме відкриття URL і F5 одразу дають повні дані, а не порожній кадр. Resolver не кидає помилку. Він перетворює відповідь на стан `ok` / `not-found` (404 або `INVALID_ID`) / `error` з `ApiProblem`, і сторінка показує відповідно дані, «не знайдено» або помилку з повтором (`onSameUrlNavigation: 'reload'` запускає resolver ще раз). Компонент отримує результат через `input` (`withComponentInputBinding`). Другий незалежний `GET /resources/:id` у компоненті був би зайвим: дублював би мережевий запит і міг показати іншу версію даних, ніж та, з якою відкрилася сторінка.

- Код: `angular-client/src/app/features/catalog/resource.resolver.ts:resourceResolver`, `resource-detail.ts:ResourceDetail.load`, `app.routes.ts`, перевірка A-T05 у `routing.spec.ts`.
- Приклад: `/catalog/res-999` → API 404 → «Майстер-клас не знайдено… res-999». `/catalog/res-01` + F5 → 0,00 грн і «Місць немає» відразу з resolver.

### V08-A5. HttpClient.get<Resource>() і неправильний тип у відповіді

Generic `<Resource>` існує лише для TypeScript: після компіляції його немає, і HttpClient просто розбирає JSON, нічого не перевіряючи. Якщо сервер поверне `speakerName: 42` або об'єкт без `id`, тип «збреше», і помилка з'явиться пізніше, наприклад як `undefined` у посиланні. Тому `getResource` спочатку отримує `unknown` і пропускає його через `assertResource`. Ця функція перевіряє поля, від яких залежить UI: `id`, `title`, цілі `priceMinor` / `available` / `version`, масив `tags`, рядки `details.speakerName` і коректну дату `details.startsAt`. Некоректна відповідь стає `ApiProblem` з кодом `INVALID_RESPONSE` і переліком полів, а resolver показує сторінці стан помилки, а не «биту» картку. Додатково `speakerLabel` має безпечне значення за замовчуванням.

- Код: `angular-client/src/app/core/api/dto-guards.ts:assertResource`, `core/api/conference-api.service.ts:getResource / getResources`, перевірка в `core/http/interceptors.spec.ts` («runtime-перевірка DTO»).
- Приклад: відповідь `{ title: 'Без id', …, details: { speakerName: 42 } }` → `ApiProblem INVALID_RESPONSE`, `fields` = `['id', 'details.speakerName']`.
