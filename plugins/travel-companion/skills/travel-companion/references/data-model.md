# Модель данных Travel Companion (v1.6)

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

## Расход (`expenses`)
- Ввод: `id` или `sourceKey`, `groupId` | `tripId` | `sourceItemId`, `description` (до 120), `amount` (число, копеек не больше, чем есть в валюте), `currency` (код ISO), `category`, `date` (ГГГГ-ММ-ДД), `notes` (до 200).
- `category`: general, food, groceries, housing, utilities, travel, transport, entertainment.
- Кто платил: `payerId` или `payers: [{ userId, amount }]`, сумма равна `amount`.
- Как делить: `splitWith: [userId]` поровну, либо `splitMode` (exact, percentage, shares) и `splits: [{ userId, value }]`.
- `groupId: null`: расход без группы, нужны `splitWith` или `splits`, пользователь должен в нём участвовать.
- В ответах: `splits[].amount` доля в валюте расхода, `fxSnapshot` курс на момент записи, `isSettlement: true` возврат долга, `comments`.
- У возврата долга меняются только сумма, валюта, дата и заметка.

## Группа расходов
`name` (до 80), `type`: roommates, trip, family, couple, other. `baseCurrency` выбирается один раз при создании. `simplifyDebts`, `addMemberIds`, `removeMemberIds`. Баланс участника больше нуля: ему должны; меньше нуля: он должен.

## Отзывы (`feedback`)
`kind`: bug, idea, other. `section`: travel, expenses, manage, other. `path`: экран, например `/expenses/#g-abc`. `text` до 4000. Статусы: new, seen, done; `note` до 2000 (только админ).

## Прочее
- Коллекции чтения `tc_list`/`tc_get`: trips, items, checks, attachments (метаданные), syncLogs.
- Пагинация: `pageToken` из ответа, ответ до ~950 КБ.
- Корзина: хранится без срока, `tc_restore` по `trashIds` из ответа `tc_delete`.
- Права ключа: `read`, `write`, `delete`. Поездку удаляет её владелец или админ, расход любой участник группы.
