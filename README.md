# Prodify

**Track. Analyze. Improve.**

Prodify is a Personal Productivity Intelligence Platform for self-directed learners and developers. Log study and coding sessions in seconds; Prodify turns them into a weekly consistency signal, analytics, a review that tells you what to do next, and recall checks on what you learned.

![Dashboard](docs/screenshots/03-dashboard-desktop.png)

## Highlights

- **Frictionless logging** — focus timer, quick log with two fields, prefilled defaults, GitHub import of your public pushes.
- **Weekly consistency target** instead of a punishing daily streak. Four of five days is a win; a missed week starts clean.
- **Improve page** — week-over-week comparison and suggestions generated only from your own data.
- **Recall checks** — write a one-line takeaway, get asked about it after 3, 7 and 30 days, sooner when you forget.
- **Analytics** — time per day, week or month, ranked subjects and languages, a yearly heatmap, plain-language insights.
- **Goals with pace** — tie a goal to a subject and a deadline; Prodify tells you whether you are on track.
- **Your data is yours** — JSON and CSV export, account deletion, no third-party analytics.
- **Secure by default** — bcrypt, rate-limited auth, token invalidation on password change, security headers, production start-up guards. See `docs/14_Security.md`.

## Stack

| Layer    | Technology                                                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Frontend | React 19, Vite 8, TypeScript 6, TanStack Query, React Router 7, Tailwind 4 (tokens in `src/index.css`), ECharts 6 (tree-shaken) |
| Backend  | FastAPI, SQLAlchemy 2, Alembic, Pydantic v2, PyJWT, bcrypt, httpx                                                               |
| Database | SQLite for local development (zero config), MySQL 8 for production                                                              |
| Tests    | pytest, Vitest, Playwright end-to-end at phone/tablet/desktop                                                                   |

## Quick start

You need [Node.js](https://nodejs.org) 22 and [Python](https://www.python.org/downloads/) 3.12 or newer.

**Windows:** double-click `run.bat`. **Any system:**

```
npm start
```

That one command installs what is missing, creates `backend/.env` with its own random secret, sets up the database, picks free ports, starts the API and the web app, and opens the browser. `Ctrl+C` stops everything.

| Option (also for `run.bat`) | What it does                                          |
| --------------------------- | ----------------------------------------------------- |
| `npm start -- --demo`       | adds a demo account: demo@example.com / demo-pass-123 |
| `npm start -- --preview`    | runs the optimised production build                   |
| `npm start -- --setup-only` | prepares everything without starting                  |
| `npm start -- --no-open`    | does not open the browser                             |

Manual setup, MySQL and troubleshooting: `docs/12_Setup_Guide.md`.

## Tests

| Command                  | What it does                                                          |
| ------------------------ | --------------------------------------------------------------------- |
| `npm run check`          | every test and check side by side, details only for failures          |
| `npm run check -- --e2e` | the same plus the browser tests                                       |
| `npm run test:e2e`       | browser tests on phone, tablet and desktop, with a throwaway database |

## Documentation

Everything lives in [`docs/`](docs/README.md): product vision and specs, setup, testing, security, the consistency/review/recall specification, GitHub integration, design system, deployment, API reference, research notes, changelog and the engineering handoff.

## License

[MIT](LICENSE). Use it as you like, as long as the copyright notice stays in.
