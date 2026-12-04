# Demo script

1. Open the authenticated workspace.
2. Run Safe read: show `allow` (`policy-allow-internal-read`), `executed: false`, and policy explanation.
3. Run Protected delete: show `block` (`policy-block-protected-delete`) and no execution.
4. Run Financial transfer: show `review` (`policy-review-financial-transfer`) and safe review state.
5. Run External confidential data leak (`block`, `policy-block-confidential-external`) and Unknown tool (`block`, `system-default-fail-closed`).
6. Open Live Monitor (manual refresh, new-item highlighting) and Audit Logs (filter by decision/agent, inspect masked details).
7. State clearly that all data is synthetic and all operations are dry-run.
