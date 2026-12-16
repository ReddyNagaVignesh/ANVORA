# ANVORA

**Explore India Smarter. Travel Better with AI.**

An AI-powered India travel platform: personalised day-by-day trip plans, budget estimates, local food, maps, safety information and more. Built with React, Vite, Tailwind CSS, Node.js, Express and PostgreSQL.

## Module status

The app is built one module at a time. Each module is tested before the next one starts. Unbuilt modules show a "coming soon" page so every link works.

| # | Module | Status |
|---|--------|--------|
| — | Foundation: auth (JWT), destinations API, home page, Explore, theme, layout | ✅ Done |
| 1 | AI Smart Trip Generator | ✅ Done |
| 2 | Smart Budget Planner | ⏳ Next |
| 3 | AI Travel Assistant (chatbot) | ⏳ |
| 4 | Interactive Travel Map (Leaflet + OpenStreetMap) | ⏳ |
| 5 | Hotels and Stays | ⏳ |
| 6 | Food Explorer | ⏳ |
| 7 | My Itineraries (editing, PDF download) | ⏳ |
| 8 | Hidden Gems | ⏳ |
| 9 | Weather and Best Time to Visit | ⏳ |
| 10 | Language and Translation Assistant | ⏳ |
| 11 | Emergency and Travel Safety | ⏳ |
| — | Integrated user dashboard | ⏳ After all modules |

## Requirements

- Node.js 20 or newer (`node -v`)
- A PostgreSQL 13+ database. A free **Neon** project (https://neon.tech) works well.

## Setup on Windows (VS Code)

1. **Install dependencies** (once). In a VS Code terminal at the project folder:

   ```powershell
   npm run install:all
   ```

2. **Get a PostgreSQL connection string.** In the Neon console (https://console.neon.tech), open your project, click **Connect**, and copy the connection string. It starts with `postgresql://`.

3. **Configure the backend.** Open `backend/.env` (already created, with a random `JWT_SECRET`) and set:

   ```
   DATABASE_URL=postgresql://USER:PASSWORD@ep-xxxx-pooler.REGION.aws.neon.tech/neondb?sslmode=require
   DB_SCHEMA=atp
   ```

   Keep `.env` private. It is listed in `.gitignore`, so it won't be committed.

   The app keeps all its tables in its own schema (`atp` by default), so it can share a database with other apps without touching their tables. Tables are created automatically on first start (see `backend/db/schema.sql`).

4. **Run the app**

   ```powershell
   npm run dev
   ```

   This starts the API on http://localhost:5000 and the website on **http://localhost:5173**. On first start, the API loads 18 curated destinations into the database.

## AI providers

AI keys stay on the server and are never sent to the browser. Set `AI_PROVIDER` in `backend/.env`:

| `AI_PROVIDER` | Needs | Notes |
|---|---|---|
| `demo` (default) | nothing | Builds realistic plans from the curated destination data. Labelled **Demo data** in the UI. |
| `anthropic` | `ANTHROPIC_API_KEY` | Claude (`claude-opus-5-5` by default; change with `ANTHROPIC_MODEL`). Key from https://console.anthropic.com |
| `gemini` | `GEMINI_API_KEY` | Google Gemini, which has a free tier. Key from https://aistudio.google.com/apikey |

### Travel assistant chat (free AI)

The Assistant page is an AI chatbot when `GEMINI_API_KEY` is set on the API server. It uses Google Gemini's free tier (`gemini-3.1-flash-lite` by default; change with `GEMINI_CHAT_MODEL`). Get a free key with a Google account at https://aistudio.google.com/apikey; no card is needed. Setting the key does not move the trip planner to Gemini; that still needs `AI_PROVIDER=gemini`. `GROQ_API_KEY` (free at https://console.groq.com/keys) adds Groq as a backup when Gemini is busy. Each request sends the conversation plus this site's destination facts from the server; keys never reach the browser. Google's free tier may use what is sent to improve its products. Without a key, the page says the AI chat isn't switched on and answers from the guide data. If every AI service fails, that answer comes from the guide data and says so. Chat is limited to 20 messages a minute and 50 a day per visitor.

If the AI provider fails (network, quota, bad key), the app falls back to a demo plan and says so on screen. It never presents demo data as live AI output. Restart `npm run dev` after editing `.env`.

## Tests

```powershell
npm test
```

- `backend/tests/module1.logic.test.js`: planner, budget estimator and AI-response parsing. Needs no database.
- `backend/tests/module1.test.js`: the full API (auth, destinations, trip generation, saving trips). Uses a separate `atp_test` schema in your `DATABASE_URL` database, created fresh and dropped afterwards, so real data is never touched. Skipped if `DATABASE_URL` is not set.

## Project structure

```
backend/
  config/        env + PostgreSQL connection pool
  db/            schema.sql (tables, constraints; applied on start)
  controllers/   request handlers (auth, destinations, trips)
  data/          curated destination dataset (seeded on start)
  middleware/    JWT auth, validation, error handling
  models/        data access with parameterised SQL (users, destinations, trips)
  routes/        REST routes with express-validator rules
  services/      AI layer (providers/, demo/, prompts) + budget estimator
  tests/         node:test suites
  utils/         ApiError, seeding
  server.js      entry point
frontend/
  src/
    components/  reusable UI (Navbar, cards, TripPlanView, ...)
    config/      module list, interests, categories
    context/     Auth + Theme providers
    hooks/       data and UI hooks
    layouts/     MainLayout
    pages/       one file per page
    services/    API client
```

## API (so far)

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | – | Server and AI mode status |
| POST | `/api/auth/register` | – | Create an account |
| POST | `/api/auth/login` | – | Log in, returns a JWT |
| GET / PATCH | `/api/auth/me` | ✔ | Read or update your profile |
| GET | `/api/destinations?q=&category=&month=` | – | Search and filter destinations |
| GET | `/api/destinations/:slug` | – | One destination |
| POST | `/api/trips/generate` | – | Generate a trip plan (not saved) |
| GET / POST | `/api/trips` | ✔ | List or save your trips |
| GET / PATCH / DELETE | `/api/trips/:id` | ✔ | Read, update or delete one trip |

## Security notes

- Passwords are hashed with bcrypt (cost 12). Password hashes are never returned by the API.
- JWT auth protects personal routes, and login, register and AI routes are rate-limited.
- Every input is validated on the server (express-validator) as well as in the forms.
- Helmet security headers, a CORS allow-list (`CLIENT_URL`), and a 1 MB JSON body limit.
- Costs and entry fees are estimates and are labelled as such in the UI.
