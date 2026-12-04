# Prompt 02 — implementation loop

Выбери следующую незавершённую P0-задачу из `docs/BACKLOG.md`. Перед кодом сформулируй критерии готовности и проверь зависимости. Реализуй вертикально: backend domain/API, persistence, затем UI только когда API проверен.

Policy engine держи чистым и детерминированным: нормализация, приоритет `block > scope denial > review > allow > default`, matched policy IDs, reason, risk. Никогда не исполняй реальный tool-call. Не используй LLM для security decision.

Проверь lint, typecheck и релевантные tests. Исправляй ошибки реализации, но не ослабляй тесты. Обнови docs и progress evidence. В конце перечисли изменённые файлы, команды и оставшиеся риски.
