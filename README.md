# Travel Companion: плагин для Claude

MCP-коннектор и скилл для работы с приложением Travel Companion из Claude Code, Cowork и Claude Desktop: смотреть поездки, брони и чек-листы, добавлять и менять пункты, читать и оставлять отзывы.

## Установка

```
/plugin marketplace add emilsa-cyber/travel-companion-plugin
/plugin install travel-companion@emil-travel
```

При включении плагин спросит:
1. **Ключ API.** В приложении: меню пользователя → «API & Claude MCP» → Create key (`read` + `write`; `delete` только если нужно). Ключ хранится в защищённом хранилище клиента, не в файлах.
2. **Адрес приложения.** По умолчанию `https://travel-companion.cloud.run`.

Затем попросите: «что дальше по моей поездке?» или вызовите `/travel-companion:next`.

## Что внутри

- `plugins/travel-companion/.mcp.json`: подключение к `/mcp` приложения с вашим ключом.
- `plugins/travel-companion/skills/travel-companion/`: правила работы со всеми инструментами и модель данных.
- Записи на production по умолчанию идут в режиме dry run, удаление только после явного подтверждения и уходит в корзину на 30 дней.
