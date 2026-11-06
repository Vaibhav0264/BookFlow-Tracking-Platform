# BookFlow Backend

Express 5 REST API with PostgreSQL, Prisma ORM 7, cookie-based JWT authentication, rotating refresh sessions, optional Google OpenID Connect sign-in, and API-enforced role checks. It serves the React client in [`../Frontend`](../Frontend/README.md).

## Requirements

- Node.js 22 or later
- npm 10 or later
- PostgreSQL 14 or later
- Google OAuth web client credentials (only needed to enable Google sign-in)

## 1. Install

From the repository root:

```powershell
cd Backend
Copy-Item .env.example .env
npm install
```

Edit `.env`. Set a real PostgreSQL password, a random JWT secret of at least 32 characters, and the correct frontend URL. Never commit `.env`.

Generate a random JWT secret in PowerShell:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

## 2. Create the database and migrate

In pgAdmin Query Tool or `psql`, run:

```sql
CREATE DATABASE bookflow;
```

Then from `Backend/`:

```powershell
npm run db:generate
npm run db:migrate -- --name init
```

Prisma 7 uses `prisma.config.ts` for the CLI connection URL and the `@prisma/adapter-pg` driver adapter at runtime. Its recommended `prisma-client` generator emits TypeScript, so the backend runs through `tsx` while the application code itself remains JavaScript.

## 3. Create the first administrator

Set `ADMIN_EMAIL`, `ADMIN_PASSWORD` and optionally `ADMIN_NAME` in `.env`. The password must be at least 12 characters and no more than 72 UTF-8 bytes.

```powershell
npm run db:seed-admin
```

The seed script refuses to change an existing account. Public registration always creates `USER`; there is no public admin-registration endpoint.

## 4. Run

```powershell
npm run dev
```

- Liveness: `GET http://localhost:5000/health/live`
- Readiness: `GET http://localhost:5000/health/ready`
- API base: `http://localhost:5000/api/v1`

## API routes

| Method | Path | Access |
|---|---|---|
| GET | `/auth/csrf` | Public; sets CSRF cookie and returns token |
| POST | `/auth/register` | Public + CSRF |
| POST | `/auth/login` | Public + CSRF |
| POST | `/auth/admin/login` | Admin credentials + CSRF |
| POST | `/auth/refresh` | Refresh cookie + CSRF |
| POST | `/auth/logout` | CSRF |
| GET | `/auth/me` | Authenticated |
| GET | `/auth/google` | Public; only when Google credentials are configured |
| GET | `/auth/google/callback` | Google OAuth callback |
| GET | `/books` | Authenticated user or admin |
| GET | `/books/stats` | Authenticated user or admin |
| GET | `/books/:id` | Authenticated user or admin |
| POST | `/books` | Admin + CSRF |
| PATCH | `/books/:id` | Admin + CSRF |
| DELETE | `/books/:id` | Admin + CSRF |

Book list query parameters: `page`, `limit` (max 100), `search` (title/author/ISBN) and `genre`. `GET /books/stats` returns total book, unique author and unique genre counts for the existing dashboard.

### Postman authentication flow

1. `GET /api/v1/auth/csrf`.
2. Copy `data.csrfToken` from the response into a Postman environment variable named `csrfToken`.
3. Ensure Postman's cookie jar retains `bookflow.csrf` for `localhost`.
4. For each POST/PATCH/DELETE to the API, add `X-CSRF-Token: {{csrfToken}}`.
5. Register or log in. The API sets `bookflow.access` and `bookflow.refresh` as HttpOnly cookies. Postman should keep them in its cookie jar.
6. `GET /api/v1/auth/me` confirms the current identity and role.
7. A regular user should receive `403` when attempting `POST /api/v1/books`; an admin should receive `201` for valid input.

For Postman, use `localhost` consistently; cookies set for `localhost` are not sent to `127.0.0.1`.

## Google OAuth setup

In Google Cloud Console, create an OAuth 2.0 Web application client and add this authorized redirect URI:

- `http://localhost:5000/api/v1/auth/google/callback`

Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_CALLBACK_URL` in `.env`. Never put the Google client secret in a `VITE_` variable. For deployment, add the real HTTPS callback and frontend redirect URLs in both Google Cloud Console and `.env`.

## Frontend connection notes

Create `Frontend/.env.local`:

```dotenv
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

Use `fetch(..., { credentials: "include" })`. First call `GET /auth/csrf`, retain the returned CSRF token in memory, and send it as `X-CSRF-Token` on every state-changing request. Do not try to read the HttpOnly access or refresh cookies in React.

Recommended endpoint response formats:

- Book list: `{ data: Book[], pagination: { page, limit, total, totalPages } }`
- Single book: `{ data: Book }`
- Auth: `{ data: { user: { id, name, email, role } } }`
- Error: `{ error: { message, details?, requestId? } }`

## Tests and checks

```powershell
npm test
npm run db:generate
npm run db:migrate
```

The starter includes focused unit tests for opaque token generation, token hashing, and constant-time equality. Add database-backed integration tests against a separate test database before release.

## Before production

- Use HTTPS and set `COOKIE_SECURE=true`.
- Use `COOKIE_SAME_SITE=lax` when frontend and API are same-site. For cross-site deployments use `none` only with HTTPS and review CORS, CSRF, browser cookie policies and trusted origins.
- Restrict CORS to the exact frontend origin.
- Configure secrets in the hosting provider, not in files.
- Add email verification, password reset, account recovery and administrator-management workflows.
- Add automated tests for login, refresh rotation/reuse detection, Google OAuth, validation and all RBAC cases.
- Configure database backups, migrations, monitoring, log retention and dependency updates.
- Consider adding a session-management UI and revoking all active sessions after a password reset or security incident.

This starter is not a claim of completed production certification. Review deployment-specific cookie, origin, TLS, rate-limit and OAuth settings before exposing it publicly.
