# Prompt 03 — verification and acceptance

Проведи evidence-based проверку AgentGuard. Не меняй код до того, как воспроизведёшь failure.

Обязательные сценарии: safe read=`allow`, protected delete=`block`, financial transfer=`review`, external confidential leak=`block`, unknown tool=`fail-closed`. Проверь invalid JSON, auth/workspace isolation, client attempt to forge decision, audit event creation, deterministic repeated result and `executed=false`.

Запусти backend unit/integration tests, frontend typecheck/lint и Playwright critical path, если окружение готово. Запиши фактические результаты в `.agents/progress.md`; не придумывай latency/correctness metrics. Составь список блокирующих defects и рекомендацию go/no-go.
