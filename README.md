# Prodify

**Track. Analyze. Improve.**

Prodify is a Personal Productivity Intelligence Platform for self-directed learners and developers. Log study and coding sessions in seconds; Prodify turns them into a weekly consistency signal, analytics, a review that tells you what to do next, and recall checks on what you learned.

![Dashboard](docs/screenshots/03-dashboard-desktop.png)

## Highlights

- **Frictionless logging** — focus timer, quick log with two fields, prefilled defaults, GitHub import of your public pushes.
- **Weekly consistency target** instead of a punishing daily streak. Four of five days is a win; a missed week starts clean.
- **Improve page** — week-over-week comparison and suggestions generated only from your own data.
- **Recall checks** — write a one-line takeaway, get asked about it after 3, 7 and 30 days.
- **Analytics** — trends, subject and language distributions, a yearly heatmap, rule-based insights.
- **Your data is yours** — JSON and CSV export, account deletion, no third-party analytics.
- **Secure by default** — bcrypt, rate-limited auth, token invalidation on password change, security headers, production start-up guards. See `docs/14_Security.md`.

## Stack

| Layer    | Technology                                                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Frontend | React 19, Vite 8, TypeScript 6, TanStack Query, React Router 7, Tailwind 4 (tokens in `src/index.css`), ECharts 6 (tree-shaken) |
| Backend  | FastAPI, SQLAlchemy 2, Alembic, Pydantic v2, PyJWT, bcrypt, httpx                                                               |
| Database | SQLite for local development (zero config), MySQL 8 for production                                                              |
| Tests    | pytest (34), Vitest (11), Playwright end-to-end at phone/tablet/desktop                                                         |

## Quick start

```powershell
# backend
cd backend
python -m venv .venv; .\.venv\Scripts\activate
pip install -r requirements-dev.txt
copy .env.example .env
alembic upgrade head
uvicorn app.main:app --reload --port 8000

# frontend (new terminal, repository root)
npm install
npm run dev        # http://localhost:5173
```

Full instructions, MySQL setup and troubleshooting: `docs/12_Setup_Guide.md`.

## Scripts

| Command                                             | Purpose                                                  |
| --------------------------------------------------- | -------------------------------------------------------- |
| `npm run dev` / `npm run build` / `npm run preview` | develop, build, serve the build                          |
| `npm run check`                                     | typecheck + lint + unit tests + build                    |
| `npm run test`                                      | unit tests                                               |
| `npm run test:e2e`                                  | browser end-to-end test (see `docs/13_Testing_Guide.md`) |
| `pytest` (in `backend/`)                            | API tests                                                |

## Documentation

Everything lives in [`docs/`](docs/README.md): product vision and specs, setup, testing, security, the consistency/review/recall specification, GitHub integration, design system, deployment, API reference, research notes, changelog and the engineering handoff.

## License

Private project. All rights reserved unless a license file is added.
