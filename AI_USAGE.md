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
- Deployed Chromium smoke check: UI loaded, API health returned **200**, and
  an unauthenticated warehouse-map request returned **401** as expected.
- The saved Playwright JSON report records nine passed Chromium tests, zero
  failures, zero skipped tests, zero flaky tests, and an execution duration of
  approximately 16.8 seconds.
- npm dependency resolution dry run: passed.
- Tracked-source scan found no private-key markers, embedded URL credentials
  or AWS access-key patterns. Local `.env` files and generated test/database
  files are ignored by Git.

The frontend and backend are separate public GitHub repositories, and their
local `main` HEADs match their respective `origin/main` branches. The hosted
UI and API are reachable; their URLs are listed in the UI README. Authenticated
workflows were not exercised against the hosted API because hosted evaluation
credentials were unavailable. The four live integration tests were run
against the local Django service.
