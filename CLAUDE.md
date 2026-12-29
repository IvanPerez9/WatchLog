# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install          # Install dependencies
npm run dev          # Start dev server at http://localhost:3000 (auto-opens browser)
npm run build        # Production build to dist/
npm run preview      # Preview production build locally
```

No linting, formatting, or test framework is configured.

## Environment Setup

Copy `.env.example` to `.env` and fill in:
- `VITE_SUPABASE_URL` — Supabase project URL
- `VITE_SUPABASE_ANON_KEY` — Supabase anonymous key
- `VITE_TMDB_API_KEY` — The Movie Database API key
- `VITE_GOOGLE_BOOKS_API_KEY` — (Optional) Google Books API key for better rate limits

Authentication uses Supabase Auth (email + password) — there is no auth token env var.

### Google Books API Key (Optional)

Without a key: ~1000 requests/day shared by IP.  
With a key: 1000 requests/day per project (more with billing).

To get a key:
1. Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
2. Create a project (or use existing)
3. Enable [Google Books API](https://console.cloud.google.com/apis/library/books.googleapis.com)
4. **Create credentials > API key**
5. Copy the key to `VITE_GOOGLE_BOOKS_API_KEY` in `.env`

`src/config.js` validates these at startup and throws if required vars are missing.

### Netlify Deployment

This project is deployed on **Netlify**. Environment variables must be configured in the Netlify dashboard.

To set up environment variables in Netlify:
1. Go to [app.netlify.com](https://app.netlify.com)
2. Select your site → **Site settings**
3. Scroll to **Build & deploy → Environment variables**
4. Click **Add a variable** and add each required variable

Required variables for production:
```
VITE_SUPABASE_URL = <your-supabase-url>
VITE_SUPABASE_ANON_KEY = <your-supabase-anon-key>
VITE_TMDB_API_KEY = <your-tmdb-api-key>
VITE_GOOGLE_BOOKS_API_KEY = <your-google-books-api-key> (optional)
```

If `VITE_AUTH_TOKEN` is still defined in Netlify, remove it and redeploy: the app no longer uses it (and anything `VITE_`-prefixed is public in the bundle).

**Important:** Variables prefixed with `VITE_` are embedded into the client bundle at build time. Never commit actual values to git — use Netlify's dashboard instead.

Netlify CLI alternative:
```bash
netlify env:set VITE_GOOGLE_BOOKS_API_KEY "your-key-here"
```

## Architecture

**WatchLog** is a React 19 + Vite 7 SPA for managing a personal library of movies, TV series, and books. Tailwind CSS is compiled at build time via PostCSS; design tokens live in `tailwind.config.js`.

### Data flow

```
App.jsx (smart container — all global state lives here)
  └── API clients (src/api/) ←→ Supabase / TMDB / Google Books
  └── Feature components (movies/, series/, books/) — presentation only
  └── Shared UI (components/shared/, components/common/)
```

`src/app.jsx` (~60 KB) is intentionally large: it owns all state (items, filters, pagination, auth, toasts), fetches data, and passes handlers down as props. Child components are mostly stateless.

### API layer (`src/api/`)

| File | Purpose |
|---|---|
| `supabase-client.js` | Supabase SDK instance |
| `supabase.js` | CRUD wrappers for movies, series, books |
| `tmdb.js` | Search + metadata fetch from TMDB; includes fuzzy similarity matching |
| `googlebooks.js` | Book search/lookup via Google Books API |

### Auth

Supabase Auth (email + password) — `src/auth/useAuth.js` wraps `supabase.auth` (signIn/signOut; no sign-up in the frontend, accounts come from the Supabase dashboard) and mirrors the session user into state; the session JWT lives in localStorage and is attached by the Supabase client. `LoginModal.jsx` handles the UI and only appears when a write is attempted (`requireAuth` in `app.jsx` queues the pending action and opens it). **Reads are public**: `SELECT` policies on `movies`/`series`/`books` are `USING (TRUE)` (see section 4 of `SUPABASE_SETUP.sql`), so the app browses without a session; `INSERT`/`UPDATE`/`DELETE` still require `auth.uid()`. There is no shared token.

### Database schema

Defined in `SUPABASE_SETUP.sql`. Key tables: `movies`, `series`, `books`, `status`. Ratings are constrained to 0.5–5.0 in 0.5 increments. All three content tables share the same status vocabulary via a `status` FK.

### Styling conventions

- Tailwind CSS utility classes throughout (no CSS modules or styled-components); semantic tokens (`ink`, `paper`, `accent`, `danger`, `font-sans`, `font-display`, `xs` breakpoint) are defined in `tailwind.config.js`
- Fonts are self-hosted via Fontsource and imported in `src/index.jsx`: **Marcellus** for display titles (`font-display`) and **Atkinson Hyperlegible** for body/UI (`font-sans`). Do not add runtime Google Fonts links
- Shared button/input/element class strings centralized in `src/styles/buttonStyles.js` (`BUTTON_STYLES`, `INPUT_STYLES`, `ELEMENT_STYLES`) — use these instead of repeating class strings
- Shared UI primitives in `src/components/common/`: `Modal` (Escape + focus trap), `Poster`, `StarRating` (accessible slider), `Skeleton`, `EmptyState`, `ErrorBanner`, `ToastStack`
- User feedback goes through the `notify()` toast in `app.jsx` — no `alert()`; icons come from the custom SVG set in `src/components/common/Icons.jsx`, avoid emoji as icons
- Every interactive element needs a `focus-visible` ring; icon-only buttons need `aria-label`
- Mobile-first responsive design; controls use `text-base sm:text-*` so iOS does not zoom on focus

## Code Style

Only add comments on complex or non-obvious code. Skip comments on self-evident logic.

### Utilities (`src/utils/`)

- `ratingUtils.js` — format ratings on the 0.5–5.0 scale
- `dateUtils.js` — relative time formatting ("2 hours ago")
- `exportUtils.js` — CSV and JSON export logic
