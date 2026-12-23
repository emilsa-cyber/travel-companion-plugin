# Travel Companion: плагин для Claude

MCP-коннектор и скилл для работы с приложением Travel Companion из Claude Code, Cowork и Claude Desktop: смотреть поездки, брони и чек-листы, добавлять и менять пункты, читать и оставлять отзывы.

## Установка

```
/plugin marketplace add emilsa-cyber/travel-companion-plugin
/plugin install travel-companion@emil-travel
```

После установки откройте плагин в списке, найдите коннектор Travel Companion и нажмите **Connect**: откроется страница приложения, войдите через Google и нажмите «Разрешить». Ключи копировать не нужно. Доступ даётся на чтение и запись (без удаления), отозвать его можно в меню приложения «API & Claude MCP».

Работает, когда на сайте стоит версия приложения 0.9.7 или новее.

Затем попросите: «что дальше по моей поездке?» или вызовите `/travel-companion:next`.

## Что внутри

- `plugins/travel-companion/.mcp.json`: подключение к `/mcp` приложения (адрес production, вход через OAuth).
- `plugins/travel-companion/skills/travel-companion/`: правила работы со всеми инструментами и модель данных.
- Записи на production по умолчанию идут в режиме dry run, удаление только после явного подтверждения и уходит в корзину на 30 дней.
