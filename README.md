# FineTracker

A private, offline-first personal **Life OS**: tasks, habits and expenses, on your phone, your computer and the web, all from **one shared database**.

| Part | Stack | Folder |
| --- | --- | --- |
| API | NestJS 11 (Fastify), Prisma 7, TypeScript | [`backend/`](backend) |
| Database | Neon Postgres | `backend/prisma/` |
| App | React Native with Expo (Android, iOS and web from one codebase), Expo Router | [`app/`](app) |
| Hosting | Render (API web service) and Vercel (web app) | [`render.yaml`](render.yaml), [`app/vercel.json`](app/vercel.json) |

The backend follows the same structure as the Ecommerce backend: `src/modules`, `src/common`, `src/config`, `src/prisma`, the same `users` and `user_authentications` tables, argon2 passwords, the same JWT guard, pino logs and Swagger.

## How the data flows

```
Phone app (offline copy) ─┐
Web app (offline copy) ───┼── POST /api/sync ──> NestJS API on Render ──> Neon Postgres
Any device ───────────────┘   (plus REST: /api/tasks, /api/habits, /api/expenses)
```

- Every change is saved on the device first, so the app works with no network.
- `POST /api/sync` pushes local changes and pulls changes from other devices in one call. If the same record was changed on two devices, the later change wins.
- Records use UUIDs made on the device, and deletes are soft (`is_deleted`), so other devices learn about them.

## Run it locally

You need Node 22 and a Postgres database (a free Neon project, or a local one).

```bash
# API
cd backend
cp .env.example .env          # fill DATABASE_URL, DIRECT_URL and JWT_SECRET
npm install
npx prisma migrate deploy     # creates the tables
npm run start:dev             # http://localhost:8050/api/docs

# App (in another terminal)
cd app
cp .env.example .env          # EXPO_PUBLIC_API_URL
npm install
npm run web                   # browser
npm start                     # then scan the QR code with Expo Go on your phone
```

On a real phone, `localhost` is the phone itself: set `EXPO_PUBLIC_API_URL` to your computer's Wi-Fi address (for example `http://192.168.1.20:8050/api`) or to the Render API.

## API at a glance

| Endpoint | What it does |
| --- | --- |
| `POST /api/auth/register`, `POST /api/auth/login` | Create an account or sign in with email or phone. Returns an access token (1 hour) and a refresh token (60 days) |
| `POST /api/auth/refresh`, `POST /api/auth/logout` | Renew tokens (each refresh token works once) and sign a device out |
| `POST /api/auth/google` | Sign in with Google (optional, set `GOOGLE_CLIENT_IDS`) |
| `GET /api/auth/me`, `POST /api/auth/change-password` | Current user; change password (signs out other devices) |
| `/api/tasks`, `/api/habits`, `/api/habits/:id/logs`, `/api/expenses`, `/api/expenses/summary` | Plain REST for each module |
| `/api/budgets`, `/api/loans`, `/api/loans/:id/payments`, `/api/loan-payments/:id` | Monthly budgets per category; loans with EMI payments (an EMI you pay is also saved as an "EMI" expense) |
| `/api/people`, `/api/people/:id/entries`, `/api/person-entries/:id` | People you lend to or borrow from, with a running balance |
| `POST /api/sync` | Offline sync for the apps |
| `GET /health` | Status of the API and the database |

Full, clickable docs: `/api/docs` on the running API.

Deploying: see [DEPLOYMENT.md](DEPLOYMENT.md).
