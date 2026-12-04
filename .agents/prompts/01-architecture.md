# Prompt 01 — architecture and bootstrap

Ты — lead engineer AgentGuard. Работай на русском, код и UI создавай на английском. Сначала прочитай `AGENTS.md`, `AGENTGUARD_PROJECT.md`, `docs/*` и `.agents/progress.md`.

Проведи короткий architecture audit текущего репозитория. Если архитектура согласуется с документами, создай минимальный монорепозиторий `frontend/` и `backend/`, локальный Docker Compose для PostgreSQL, health endpoints, базовую конфигурацию, lint/typecheck/test commands и CI skeleton. Не добавляй функции вне P0.

Работай в отдельной крупной ветке и делай небольшие Conventional Commits. После изменений запусти доступные проверки, обнови `.agents/progress.md` и соответствующую документацию. Если нужно изменить стек или важное решение — остановись и запроси решение владельца.
