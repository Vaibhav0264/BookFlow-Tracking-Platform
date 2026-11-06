# BookFlow Frontend

The BookFlow web client is a React 19 + TypeScript single-page application built with Vite, React Router, and Tailwind CSS. It connects to the Express API in [`../Backend`](../Backend/README.md); book and account data are stored by the backend in PostgreSQL.

## Features

- Sign up and sign in with email/password; Google sign-in is available when enabled by the backend.
- Dashboard statistics and recently added books.
- Search and filter the paginated book catalogue.
- Book detail, create, edit, and delete flows. All users can browse; only administrators can manage books.
- Cookie-based sessions, automatic session restoration, and CSRF protection for write requests.
- Component and page tests with Vitest, React Testing Library, and jsdom.

## Requirements

- Node.js 22 or later (matches the repository CI configuration).
- npm 10 or later.
- A running backend for sign-in and application data. See the [backend setup guide](../Backend/README.md).

## Local development

From the repository root, install and start each app in a separate terminal:

```powershell
cd Backend
Copy-Item .env.example .env  # first run only; configure PostgreSQL as described in Backend/README.md
npm install
npm run dev
```

```powershell
cd Frontend
npm install
npm run dev
```

Vite serves the app at `http://localhost:5173`. By default, API requests go to `http://localhost:5000/api/v1`. To use another API URL, create `Frontend/.env.local`:

```dotenv
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

The backend's `FRONTEND_URL` must match the browser origin (default `http://localhost:5173`) so credentialed CORS requests and session cookies work.

## Commands

Run these commands from `Frontend/`:

```bash
npm run dev       # start Vite development server
npm run build     # type-check and create the production bundle in dist/
npm run preview   # serve the production bundle locally
npm run lint      # run ESLint
npm run test      # run Vitest in watch mode
npm run test:run  # run Vitest once
npm run test:ui   # open the Vitest UI
npm run coverage  # run tests and generate coverage
```

## Routes and deployment base path

The app uses Vite's `BASE_URL` as its React Router basename. The default build uses `/`, which works when the app is served from a domain root. For a GitHub Pages project site or another subpath deployment, set `VITE_BASE_PATH` to the deployment path in `Frontend/.env.local` or in the deployment environment (for example, `VITE_BASE_PATH=/your-project/`). Vite applies that value to both generated asset URLs and the router basename.

The repository GitHub Actions workflow at [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) runs lint, frontend tests, and a production build. It does not deploy the site.

## Source layout

- `src/api/` — typed HTTP clients for authentication and books.
- `src/components/` — shared UI and route guards.
- `src/context/` — authentication and book state.
- `src/layouts/` — authenticated application shell.
- `src/pages/` — login, registration, dashboard, catalogue, and book views.
- `src/types/` — shared frontend types.
- `src/test/` — Vitest setup and test utilities.
