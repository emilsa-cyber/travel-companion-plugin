# Модель данных Travel Companion (v1.14)

## Поездка (`trips`)
`id`, `name`, `dest`, `start`, `end` (`ГГГГ-ММ-ДД` или `""`), `notes` (до 5000 — только факты), `groupId` (id группы расходов или `null` для личной), `visibility` (`private` | `group`, ставит сервер), `ownerId`, `createdAt`, `updated`.
- Группа привязывается через `groupId`; менять и отвязывать её может только владелец поездки или админ.
- Смена или отвязка группы в `tc_upsert_trip` (и при `dryRun: true`, и при записи) возвращает:
  - `warnings` (в корне ответа и в `operations[0]`): готовый текст на английском, пользователю перескажи по-русски;
  - `operations[0].accessLoss`: `{ previousGroupId, previousGroupName, nextGroupId, nextGroupName, users: [{ id, name }] }`. `users` — кто потеряет доступ к поездке (без владельца ключа), при отвязке `nextGroupId` и `nextGroupName` равны `null`. Пустой `users` значит, что доступ никто не теряет, но старые ссылки-приглашения всё равно перестанут открывать поездку.
- Фильтры `tc_list_trips`: `query` (по названию, направлению, заметкам), `groupId` (`null` — только личные), `startFrom`, `startTo`, `updatedSince`, `includeCounts` (`counts: { items, openChecks, diaryShared }`, без приватных записей).
- `tc_get_trip`: `include` принимает `items`, `checks`, `attachments`, `diary` (только общие записи) и `expenses` (сводка по привязанной группе: `enabled`, `groupId`, `total`, `spentByCurrency`, `balances`, `debts`, `byCategory`).
- `tc_check_trip` (`GET /api/v1/trips/:id/check`): возвращает `{ ok, summary: { errors, warnings, info, activeItems, openChecks }, hotelGaps, cancelBySoon, issues }`. Коды: `DATE_RANGE_INVALID`, `OUTSIDE_TRIP`, `HOTEL_OVERLAP`, `HOTEL_GAP`, `MISSING_TO_PLACE`, `MISSING_HOTEL_DETAILS`, `MISSING_BOOKING_CODE`, `CANCEL_BY_PAST`, `CANCEL_BY_SOON`, `POSSIBLE_DUPLICATE`, `BOOKED_WITHOUT_EXPENSE`, `BOOKING_PRICE_CHANGED`, `OPEN_CHECKS`.
  - `BOOKING_PRICE_CHANGED` (`warning`): цена брони (`itemIds`) изменилась после записи её расхода; старая и новая цена и id расхода указаны в `message`. Проверяются только расходы группы, привязанной к поездке. Сигнала нет, если сумма и валюта расхода уже равны новой цене, цену очистили, бронь отменена или заменена.
- В `tc_upsert_trip` можно передать `diaryNote` (до 2000, на корне или внутри `trip`) и `localDate` (`ГГГГ-ММ-ДД`, ±1 день от UTC) — сохранится как общая запись `kind: "change"` в дневнике.
- `tc_delete` на `trips` с `cascade: true` удаляет связанные `items`, `checks`, `attachments` и `diary` (`childCounts.diary`). Приватные записи дневника маскируются в предпросмотре как `(private diary entry)` и не попадают в `trash/` через MCP/PAT.

## Пункт плана / бронь (`items`)
Обязательные при создании: `tripId`, `kind`, `title`.
- `kind`: `flight`, `hotel`, `transport`, `museum`, `activity`, `food`, `shopping`, `other`, `note`
- `status`: `booked`, `planned`, `idea`, `superseded`, `cancelled`
- `date`, `time`, `endDate`, `endTime`: `ГГГГ-ММ-ДД`, `ЧЧ:ММ`
- Локации:
  - `place` (до 300): основной адрес/место (для `flight`/`transport` — точка отправления). По нему строятся карты и маршрут дня; для отеля он показывается и в день выезда.
  - `toPlace` (до 300): точка прибытия для `flight`/`transport` (для карты и такси по прилёте).
  - `localPlace` (до 300): название/адрес на местном языке для карточки такси.
  - Координаты в API не передаются — сервер геокодирует адреса через OpenStreetMap.
- Детали: `code` (код брони; номер рейса, только если кода брони нет; до 100), `provider` (до 160), `price` (строка до 80 с валютой), `link` (`https://…`, до 2048), `notes` (до 5000 — только факты).
- Управление: `done` (булево), `cancelBy` (`ГГГГ-ММ-ДД`), `supersedesId`, `sourceKey` (до 200, ключ идемпотентности), `hasAttachment`, `qrData` (до 1500).
- Дневник изменений: `diaryNote` (до 2000, на элементе или на корне для одиночной правки) и `localDate` (`ГГГГ-ММ-ДД`, ±1 день от UTC; для `/api/v1/push` и `/api/v1/delete` также заголовок `X-Local-Date`). Поле `changeNote` (до 400) **устарело** — используй `diaryNote` или `tc_add_diary_entry`.
- Неизменяемые: `id`, `tripId`, `ownerId`, `createdAt`.
- Пакет: до 50 пунктов. Без `id` сервер строит детерминированный id из `sourceKey`, повтор безопасен.
- Фильтры `tc_list_items`: `tripId`, `kind`, `status`, `dateFrom`, `dateTo`, `cancelByTo` (срок бесплатной отмены ≤ даты), `sourceKey`, `query` (по `title`, `place`, `localPlace`, `toPlace`, `code`, `provider`, `notes`), `updatedSince`.

## Дневник поездки (`diary`)
Только общие записи (`private: false`). Личные записи (`private: true`) никогда не отдаются, не создаются, не меняются, не попадают в `tc_export`, `tc_changes` (ни в `changes`, ни в `deleted`), `tc_list_trash` и не восстанавливаются через MCP/API. (В веб-приложении автор из своей браузерной сессии может вернуть собственную удалённую личную запись с сохранением `private: true`.)
- Поля: `id`, `tripId`, `date` (`ГГГГ-ММ-ДД`), `text` (до 5000), `kind` (`note` | `change` | `idea`), `source` (`user` | `auto` | `mcp` | `api`), `sourceKey` (опциональный ключ идемпотентности до 200), `itemId`, `itemTitle` (до 200), `photos` (до 10 `https://` ссылок), `photoNote` (до 200), `private` (всегда `false` через MCP), `authorId`, `authorName`, `createdAt`, `updated`.
- У автозаписей (`source: "auto"`) дополнительно хранится поле `auto` с деталями diff (веб-интерфейс рисует их на языке пользователя). Дата записи `Добавлено: …` — день добавления (`localDate` / `localToday`), а дата самого пункта хранится в `text` и `auto.date`.
- Фильтры `tc_list_diary`: `tripId`, `kind`, `source`, `sourceKey`, `itemId`, `dateFrom`, `dateTo`, `query` (по `text`, `itemTitle`, `photoNote`).
- Идемпотентность: передача `sourceKey` в `tc_add_diary_entry` или `tc_add_diary_entries` обновляет существующую запись вместо дубля (`action: "create" | "update"`); дубль `sourceKey` внутри одного пакета возвращает `DUPLICATE_SOURCE_KEY`.
- Пакетное добавление: `tc_add_diary_entries` (`POST /api/v1/diary/batch`), до 50 записей атомарно (`createdCount`, `updatedCount`).
- Мягкое удаление: `tc_delete_diary_entry` (и `DELETE /api/diary/:id` в веб-приложении) переносит общую запись в `trash/` и возвращает `trashId` / `trashIds` для `tc_restore`.
- Экспорт и синхронизация: `tc_export` возвращает общие записи в `collections.diary`; `tc_changes` поддерживает `collections: ["diary"]`.
- Права: читать и добавлять может участник поездки; менять — автор; удалять — автор или админ.
- Автозапись во время идущей поездки: `tc_upsert_trip`, `tc_upsert_items` и `tc_delete` сами пишут `kind: "change"` (`source: "auto"`) на дату `localDate` (или UTC при отсутствии), кроме переключения одного `done`. Если передан `diaryNote`, пишется он с `source: "mcp"`.

## Чек-лист (`checks`)
`tripId`, `group` (до 60), `text` (до 300), `note` (до 1000), `done`, `order` (целое, `0..4102444800000`). Пакет до 100.

## Расходы (`expenses`)
- Ввод: `id` или `sourceKey`, `groupId` | `tripId` | `sourceItemId`, `description` (до 120), `amount` (число), `currency` (код ISO), `category`, `date` (`ГГГГ-ММ-ДД`), `notes` (до 200).
- `category`: `general`, `food`, `groceries`, `housing`, `utilities`, `travel`, `transport`, `entertainment`.
- Кто платил: `payerId` или `payers: [{ userId, amount }]` (сумма равна `amount`).
- Как делить: `splitWith: [userId]` поровну, либо `splitMode` (`exact`, `percentage`, `shares`) и `splits: [{ userId, value }]`.
- `sourcePriceSnapshot` (только в ответах, передавать его нельзя): цена брони на момент записи расхода. `text` — цена как в брони; `amount` и `currency` есть, только когда цена читается однозначно (`960 ILS`, но не `от 900 до 1000`).
  - Ставится сервером, когда новый расход создан с `sourceItemId`, а у брони заполнена `price`. У расходов, записанных до `1.14.0`, снимка может не быть, тогда нет и сигнала `BOOKING_PRICE_CHANGED`.
  - Правки названия, даты, долей и заметки снимок не меняют.
  - Обновляется до текущей цены брони, когда в `tc_upsert_expenses` переданы `id`, тот же `sourceItemId` и новая `amount` (при смене валюты ещё и `currency`). С прежней суммой снимок не обновится и сигнал останется.
- `sourceItemId` задаётся только при создании; у брони может быть один расход (`BOOKING_HAS_EXPENSE` возвращает `expenseId` существующего).
- `groupId: null`: расход без группы, нужны `splitWith` или `splits`, пользователь должен в нём участвовать.
- Фильтры `tc_list_expenses`: `ids`, `groupId`, `tripId`, `sourceItemId`, `userId`, `payerId`, `category` (или `settlement`), `dateFrom`, `dateTo`, `query`, `includeSettlements`.
- `tc_settle_up`: `fromUserId`, `toUserId`, `amount`, `currency` (обязателен без `groupId`/`tripId`), `groupId` или `tripId`, `date` (`ГГГГ-ММ-ДД`, по умолчанию сегодня), `paymentMethod`, `notes`.
- Комментарии: `tc_add_expense_comment`, `tc_update_expense_comment` (`editedAt`), `tc_delete_expense_comment` (менять и удалять можно только свои комментарии).
- В ответах: `splits[].amount` доля в валюте расхода, `fxSnapshot` курс на момент записи, `isSettlement: true` возврат долга, `comments`.
- У возврата долга меняются только сумма, валюта, дата и заметка.

## Группа расходов
`name` (до 80), `type`: `roommates`, `trip`, `family`, `couple`, `other`. `baseCurrency` выбирается один раз при создании. `simplifyDebts`, `addMemberIds`, `removeMemberIds`, `wallets` (общие кошельки взрослых и детей). `singleParty: true` — группа из 1 человека или 1 общего кошелька (режим учёта расходов без перерасчётов). Баланс > 0: участнику должны; < 0: он должен.

## Корзина (`trash`)
- `tc_list_trash` возвращает `{ trash: [{ id, originalCollection, originalId, tripId, tripName, groupId, groupName, amount?, currency?, label, ownerId, deletedBy, deletedAt }] }` (включая `originalCollection: "diary"` для общих записей; приватные записи скрыты от MCP/PAT).
- `tc_restore` принимает `trashIds` (значение `trash[].id` из `tc_list_trash` или `trashIds` из ответа `tc_delete` / `trashId` из `tc_delete_diary_entry`).
- В веб-приложении единая корзина находится в **«Управление» → «Корзина»** (`/manage/#trash`). Хранится без срока.

## Отзывы (`feedback`)
`kind`: `bug`, `idea`, `other`. `section`: `travel`, `expenses`, `manage`, `other`. `path`: экран, например `/expenses/#g-abc`. `text` до 4000. Статусы: `new`, `seen`, `done`; `note` до 2000 (только админ).

## Прочее
- `tc_health` возвращает `capabilities.diary` (`kinds`, `sources`, `sharedOnly: true`, `maxPhotos: 10`) и `capabilities.expenses`.
- Коллекции чтения `tc_list`/`tc_get`: `trips`, `items`, `checks`, `attachments` (метаданные), `syncLogs`.
- Пагинация: `pageToken` из ответа, ответ до ~950 КБ.
- Права ключа: `read`, `write`, `delete`. Поездку удаляет её владелец или админ, расход — любой участник группы.
