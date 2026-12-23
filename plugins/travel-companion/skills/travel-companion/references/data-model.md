# Модель данных Travel Companion (v1.2)

## Поездка (`trips`)
`id`, `name`, `dest`, `start`, `end` (ГГГГ-ММ-ДД или ""), `notes` (до 5000), `groupId` (id группы расходов или null для личной), `visibility` (`private` | `group`, ставит сервер), `ownerId`, `createdAt`, `updated`.
Группа привязывается через `groupId`; менять и отвязывать её может только владелец поездки или админ.

## Пункт плана / бронь (`items`)
Обязательные при создании: `tripId`, `kind`, `title`.
- `kind`: flight, hotel, transport, museum, activity, food, shopping, other, note
- `status`: booked, planned, idea, superseded, cancelled
- `date`, `time`, `endDate`, `endTime`: ГГГГ-ММ-ДД, ЧЧ:ММ
- `place` (до 300), `localPlace` (название на местном языке), `code` (код брони или номер рейса, до 100), `provider` (до 160), `price` (строка до 80, с валютой), `link` (https, до 2048), `notes` (до 5000)
- `done` (булево), `cancelBy`, `supersedesId`, `sourceKey` (до 200, ключ идемпотентности), `changeNote` (до 400), `hasAttachment`, `qrData` (до 1500)
- Неизменяемые: `id`, `tripId`, `ownerId`, `createdAt`.
- Пакет: до 50 пунктов. Без `id` сервер строит детерминированный id из `sourceKey`, повтор безопасен.

## Чек-лист (`checks`)
`tripId`, `group` (до 60), `text` (до 300), `note` (до 1000), `done`, `order` (целое, 0..4102444800000). Пакет до 100.

## Отзывы (`feedback`)
`kind`: bug, idea, other. `section`: travel, expenses, manage, other. `path`: экран, например `/expenses/#g-abc`. `text` до 4000. Статусы: new, seen, done; `note` до 2000 (только админ).

## Прочее
- Коллекции чтения `tc_list`/`tc_get`: trips, items, checks, attachments (метаданные), syncLogs.
- Пагинация: `pageToken` из ответа, ответ до ~950 КБ.
- Корзина: хранится без срока, `tc_restore` по `trashIds` из ответа `tc_delete`.
- Права ключа: `read`, `write`, `delete`; удаление только у админа или владельца записи.
