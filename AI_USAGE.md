# AI usage disclosure

AI assistance was used during the iterative development and assessment
preparation of this project:

- **VS Code Agent (Copilot SDK in VS Code):** assisted with repository
  inspection, implementation and refinement of the React and Django
  applications, Playwright integration coverage, documentation, and execution
  of local checks.
- **ChatGPT:** assisted with requirement decomposition, technical planning
  and review of implementation/documentation approaches.

AI output was treated as a draft, not as proof of correctness. Repository
contracts were inspected directly, and reported results below come from
commands actually run against this workspace. Temporary integration
credentials were passed through local process environment variables; they
were not added to source or documentation.

## Verification results recorded for this assessment

- Django `check`: passed.
- Fresh SQLite migrations and `makemigrations --check --dry-run`: passed.
- Django API tests: **8 passed**.
- `seed_demo`: ran twice successfully on the same fresh database.
- Frontend `npm run lint`: passed.
- Frontend `npm run build`: passed.
- Mocked Chromium Playwright suite: **9 passed**.
- Live Chromium browser-to-Django integration suite: **4 passed**.
- npm dependency resolution dry run: passed.
- Local secret-pattern scan found no private-key markers or literal
  `EVAL_*_PASSWORD` assignments in scanned source/document files.

The workspace is not a Git repository, so Git-tracked-file status could not be
verified. No GitHub repositories or hosted deployments were created. Their
URLs remain placeholders in the UI README.
