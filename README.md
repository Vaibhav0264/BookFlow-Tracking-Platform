# BookFlow — Book Tracking and Management Platform

BookFlow is a full-stack book management application. Its React and TypeScript frontend talks to an Express REST API backed by PostgreSQL and Prisma. Users can browse and search the catalogue; administrators can create, edit, and delete books.

## Repository layout

| Directory | Description | Setup guide |
|---|---|---|
| `Frontend/` | React 19, TypeScript, Vite, and Tailwind CSS client | [Frontend README](Frontend/README.md) |
| `Backend/` | Express 5 API, Prisma 7, PostgreSQL, authentication, and authorization | [Backend README](Backend/README.md) |
| `.github/workflows/ci.yml` | CI for frontend lint/tests/build and backend generation/tests | — |

## Quick start

Requirements: Node.js 22+, npm 10+, and PostgreSQL 14+.

1. Follow the [backend guide](Backend/README.md) to configure `Backend/.env`, create the PostgreSQL database, apply migrations, and create the first administrator.
2. In one terminal, start the API:

   ```powershell
   cd Backend
   npm install
   npm run dev
   ```

3. In another terminal, start the web client:

   ```powershell
   cd Frontend
   npm install
   npm run dev
   ```

4. Open `http://localhost:5173`. The client uses `http://localhost:5000/api/v1` by default. See the [frontend guide](Frontend/README.md) for configuration and scripts.

## Architecture at a glance

- **Frontend:** React Router routes, auth/book contexts, and typed API modules. Session cookies are sent with credentialed requests; mutating requests obtain and send a CSRF token.
- **Backend:** versioned `/api/v1` endpoints, Zod request validation, cookie-based access and rotating refresh sessions, optional Google OpenID Connect, and role checks enforced by the API.
- **Database:** PostgreSQL schema and migrations are managed by Prisma. Book mutations record audit events.
- **Access:** authenticated users can view books; only `ADMIN` accounts can change the catalogue. Public registration creates regular users only.

## CI

GitHub Actions runs on pushes and pull requests targeting `main`. The workflow lints, tests, and builds the frontend, then generates Prisma Client and runs backend tests. It does not deploy either app.

For API endpoints, environment variables, OAuth configuration, database setup, and production deployment considerations, see the [backend README](Backend/README.md). For frontend commands and configuration, see the [frontend README](Frontend/README.md).
