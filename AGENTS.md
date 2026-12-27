# Инструкции для AI-агентов (AGENTS.md)

Единые правила работы для всех агентов в репозитории `emilsa-cyber/travel-companion-plugin`.

## Баги, улучшения и фичи — GitHub Issues

Все баги, улучшения и идеи по плагину, MCP-коннектору и скиллу ведутся в общем трекере основного репозитория с меткой **`plugin`**:
**https://github.com/emilsa-cyber/travel-companion/issues**

```bash
# Посмотреть задачи по плагину и скиллу
gh issue list --repo emilsa-cyber/travel-companion --label plugin --state open

# Записать новую задачу (без создания PR)
gh issue create --repo emilsa-cyber/travel-companion --title "..." --label "plugin,improvement" --body "..."
```

Полные правила работы с метками, отзывами `tc_feedback` и постоянные решения Эмиля: [`emilsa-cyber/travel-companion/AGENTS.md`](https://github.com/emilsa-cyber/travel-companion/blob/main/AGENTS.md).

## Связь с Pull Requests
- В описании PR указывай перекрёстную ссылку: `Fixes emilsa-cyber/travel-companion#<N>`.
- Все изменения вноси через ветку и PR в `main`.

## Синхронизация и проверки
- Держи `SKILL.md` и `references/*.md` синхронизированными с MCP-инструментами основного репозитория (`travel-companion`).
- При изменении скилла, команд или манифестов поднимай SemVer в `plugins/travel-companion/.claude-plugin/plugin.json`.
- Обязательная проверка перед PR:
  ```bash
  node scripts/validate.mjs
  ```
  Скрипт проверяет манифесты, YAML frontmatter, ссылки на `references/*.md` и наличие всех 33 инструментов `tc_*` в `SKILL.md`.
