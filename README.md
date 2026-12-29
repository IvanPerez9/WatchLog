# Ivan's WatchLog

Web application to manage your movies, series and books library. Track watched/read, pending, and in-progress items with automatic TMDB and Google Books synchronization.

📖 **Read this in**: [Español](README.es.md)

## 🌐 Live Demo


[https://watchlog-vtlx.netlify.app/](https://watchlog-vtlx.netlify.app/) - Hosted on Netlify

See all features in action: authentication, adding movies with poster search, rating system, filters, and more.

![WatchLog Demo](docs/media/WatchLog.gif)

## 📋 Table of Contents
- [Description](#description)
  - [Why does it exist?](#why-does-it-exist)
  - [Principles](#principles)
- [Features](#features)
  - [Core](#core)
  - [Search and Filtering](#search-and-filtering)
  - [Data and Synchronization](#data-and-synchronization)
  - [Interface](#interface)
- [Requirements](#requirements)
- [Installation](#installation)
- [Usage](#usage)
- [Deploy](#deploy)
- [Technologies](#technologies)
- [Project Structure](#project-structure)
- [Development](#development)
- [License](#license)
- [Resources](#resources)
- [Future Improvements](#future-improvements)

## 📖 Description

Web application to manage your movies, series and books library. Track watched/read, pending, and in-progress items with automatic TMDB and Google Books synchronization.

### Why does it exist?

**Ivan's WatchLog** was born from the need to have a single centralized place to manage all your entertainment content. Tired of using third-party applications or CSVs to record what movies you watched.

**Future vision:** Expand beyond movies to include TV series and books. A unified space where you **own your data** and can access it from any device, anytime.

### Principles

- 🎯 **Centralized** - All your content in one place
- 🔒 **Private** - Your data, your server, no spying algorithms
- 📱 **Accessible** - From mobile, tablet or desktop
- 🚀 **Open** - Open source, you can fork and customize

## ✨ Features

### Core
- 🎬 **Movies, Series & Books** - Complete CRUD for movies, TV series and books
- 🔐 **Secure Authentication** - Email + password via Supabase Auth (JWT, no secrets in the frontend)
- 💾 **Persistence** - All data stored in PostgreSQL (Supabase)

### Status Management
- **Movies**: Pending, Watched, Favorite
- **Series**: Pending, Watched, Favorite, Watching (track current season with progress bar)
- **Books**: Pending, Reading, Read, Favorite (track reading progress via status and rating)
- Track seasons watched for series with visual progress indicator
- Shows 0% progress for pending series to avoid confusion

### Search and Filtering
- 🔍 **Global Search** - By title, year, or director
- 🎭 **Filter by Status** - View content by current status
- ⭐ **Filter by Rating** - Find highly-rated content
- 🎬 **Filter by Genre** - Organize by content type
- 📊 **Statistics** - Visual breakdown by status

### Data and Synchronization
- 🖼️ **Automatic Posters** - TMDB integration for covers
- 📚 **Books Metadata** - Google Books integration for covers, pages, genres and ISBN
- ⭐ **Rating System** - Rate with half-star precision
- 📥 **Export Data** - Download library as CSV or JSON

### Interface
- 📱 **Responsive Design** - Mobile, tablet and desktop (two-column grid from 420px)
- ⚡ **Ultra Fast** - Built with Vite
- 🌙 **Dark Theme** - "Marquesina" palette: warm charcoal surfaces, a single amber/brass accent, coral alerts and serif display headings
- ♿ **Accessible by default** - Keyboard-friendly star rating, labelled icon buttons, focus-visible rings, accessible modals (Esc + focus trap)
- 🎨 **Consistent states** - Skeleton loading grid, empty states with CTA, error banner with retry and toast notifications

## 📋 Requirements

- **Node.js** 16 or higher
- **npm** or **yarn**
- Account on [Supabase](https://supabase.com) (free)
- API key from [TMDB](https://www.themoviedb.org/settings/api) (free)

## 🚀 Installation

### 1. Fork the repository

👉 **Click "Fork" button** on [GitHub](https://github.com/IvanPerez9/WatchLog) to create your own copy.

Then clone your fork:

```bash
git clone https://github.com/YOUR-USERNAME/WatchLog.git
cd WatchLog
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure Supabase

1. Create a free account on [Supabase](https://supabase.com)
2. Create a new project
3. Go to **SQL Editor** and execute `SUPABASE_SETUP.sql` from this repo
4. Copy your credentials:
   - `VITE_SUPABASE_URL`: Settings → API → Project URL
   - `VITE_SUPABASE_ANON_KEY`: Settings → API → anon key

### 4. Configure environment variables

Create a `.env` file in the root (never commit this!):

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
VITE_TMDB_API_KEY=your_tmdb_api_key
```

⚠️ **Security**: Add `.env` to `.gitignore` - it's already there, never push this file!

Reference: See `.env.example` for the structure

### 5. Get TMDB API Key (Optional but Recommended)

1. Register on [TMDB](https://www.themoviedb.org/settings/api)
2. Create an API key (free tier available)
3. Add it to `.env` as `VITE_TMDB_API_KEY`

### 6. Enable Supabase Auth

1. Dashboard → **Authentication → Users → Add user** (email + password).
   The frontend only offers **Sign in** — accounts are created from the dashboard.
2. Dashboard → **Authentication → Providers → Email**:
   - Enable the Email provider
   - Turn **OFF** "Confirm email"
   - Turn **OFF** "Allow new users to sign up"

### 7. Start development

```bash
npm run dev
```

Open http://localhost:3000

## 💻 Usage

### View & Search
Browsing works **without signing in**:
- 👁️ Switch between Movies, Series and Books tabs
- 🔍 Search movies/series by title, year, or director
- 📚 Search books by title, author or ISBN
- 🎭 Filter by status (Pending, Watched, Favorite, Watching)
- ⭐ Filter by minimum rating
- ↕️ Sort by last update, title, year or rating (plus author for books)

### Manage Content
These actions open the sign-in dialog first:
- ➕ Add new movies/series
- ⭐ Rate with half-star precision
- 🎯 Change status
- 🗑️ Delete items

### Series-Specific
- 📺 Track current season with +/- buttons
- 📊 Progress bar shows seasons watched
- 📥 Auto-sync from TMDB

### Books-Specific
- 📚 Add books using Google Books search (by title, author or ISBN)
- 🔍 Avoid duplicates by checking existing library ISBNs
- 🧠 Fill missing ISBNs in existing books using Google Books

## 🚀 Deploy

### Netlify (Recommended)

1. Push to GitHub
2. Connect to [Netlify](https://app.netlify.com)
3. Automatic configuration:
   - Build: `npm run build`
   - Publish: `dist`
4. Add environment variables in dashboard
5. ✨ Automatic deploy on each push


## 🛠️ Technologies

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | React + Vite | Interactive UI |
| Styles | Tailwind CSS + design tokens | Responsive styling and theming |
| Fonts | Atkinson Hyperlegible + Marcellus, self-hosted via Fontsource | Body text and display titles |
| Icons | Custom SVG icons (`src/components/common/Icons.jsx`) | Modern icons |
| Backend | Supabase | PostgreSQL + REST API |
| External Data | TMDB API / Google Books API | Movies, series and books metadata |
| Auth | Supabase Auth (email + password) | Security |

## 📁 Project Structure

```
watchlog/
├── src/
│   ├── app.jsx                    # Main application component
│   ├── config.js                  # Configuration
│   ├── index.jsx                  # Entry point
│   ├── api/
│   │   ├── supabase.js            # Supabase REST client
│   │   ├── supabase-client.js     # Supabase client instance
│   │   ├── tmdb.js                # TMDB API client
│   │   └── googlebooks.js         # Google Books API client
│   ├── auth/
│   │   └── useAuth.js             # Authentication hook
│   ├── components/
│   │   ├── auth/
│   │   │   └── LoginModal.jsx     # Login modal component
│   │   ├── common/                # Reusable components
│   │   │   ├── EmptyState.jsx     # Empty / no-results state
│   │   │   ├── ErrorBanner.jsx    # Inline error with retry
│   │   │   ├── Modal.jsx          # Accessible modal shell
│   │   │   ├── Poster.jsx         # Poster with fallback + delete action
│   │   │   ├── Skeleton.jsx       # Card / grid loading skeletons
│   │   │   ├── StarRating.jsx     # Accessible 0.5–5 rating control
│   │   │   └── ToastStack.jsx     # Success / error notifications
│   │   ├── movies/                # Movie-specific components
│   │   │   └── MovieCard.jsx
│   │   ├── series/                # Series-specific components
│   │   │   └── SeriesCard.jsx
│   │   ├── books/                 # Book-specific components
│   │   │   └── BookCard.jsx
│   │   └── shared/                # Shared UI components
│   │       ├── AddItemForm.jsx
│   │       ├── Filters.jsx
│   │       ├── Stats.jsx
│   │       └── Export.jsx
│   ├── styles/
│   │   └── buttonStyles.js        # Button / input tokens and variants
│   └── utils/
│       ├── ratingUtils.js
│       ├── exportUtils.js
│       ├── sortUtils.js
│       └── dateUtils.js
├── public/
├── index.html
├── tailwind.config.js             # Design tokens (colors, fonts, breakpoints)
├── package.json
├── vite.config.js
├── .env.example
└── README.md
```

## 💻 Development

### Available Scripts

```bash
npm run dev      # Development with HMR
npm run build    # Optimized build
npm run preview  # Build preview
```

### Environment variables in development

Use `.env.example` as reference for new contributors.

### Design system

All colours, typography, radii and shadows are defined once in `tailwind.config.js` and used through semantic tokens:

| Token | Value | Use |
|---|---|---|
| `ink-900` / `ink-800` / `ink-700` | `#15130f` / `#24211b` / `#373229` | Page background, surfaces, controls |
| `accent-400` | `#f2b84b` | Single accent (marquee amber): primary actions, active state, stars, progress, focus rings |
| `danger-500` | `#ff705c` | Errors, alerts and destructive actions |
| `paper` / `paper-muted` | `#f8f4e9` / `#bcb4a2` | Main text / secondary text, with high contrast on dark surfaces |
| `font-display` | `Marcellus` | Brand, modal and card titles |
| `font-sans` | `Atkinson Hyperlegible` | Body copy and controls |
| `xs` breakpoint | `420px` | Two-column card grid on mobile |

Fonts are self-hosted with Fontsource and imported once in `src/index.jsx` (`@fontsource/marcellus/latin-400.css`, `@fontsource/atkinson-hyperlegible/latin-400.css` and `latin-700.css`), so the app makes no runtime requests to Google Fonts.

Conventions:

- Use `BUTTON_STYLES`, `INPUT_STYLES` and `ELEMENT_STYLES` from `src/styles/buttonStyles.js` instead of hardcoding button and input classes.
- Every interactive element must have a visible `focus-visible` ring (already included in the shared styles).
- User feedback goes through the toast stack (`notify` in `src/app.jsx`) — never `alert()`.
- Loading states use skeletons (`GridSkeleton`), errors use `ErrorBanner` with retry, and empty states use `EmptyState` with a CTA.
- Modals use the shared `Modal` component (Escape to close, focus trap, backdrop click) and icon-only buttons always carry an `aria-label`.
- Icons come from the project's own SVG set in `src/components/common/Icons.jsx`; avoid emoji as icons.

### Database backups

The Supabase free plan has no automatic backups. This repo ships two GitHub
Actions workflows:

- `.github/workflows/backup-database.yml` — every **15 days** (1st and 16th) it
  exports movies, series and books to **plain JSON** and commits the files to
  this repo as `backup/watchlog-YYYY-MM-DD-<type>.json`.
- `.github/workflows/cleanup-backups.yml` — **monthly**, deletes backups older
  than 30 days.

Setup: repo → **Settings → Secrets and variables → Actions** and add:
- `DATABASE_URL` — Supabase **Session pooler** connection string (Connect → URI).
  GitHub runners are IPv4-only, the direct connection is IPv6.

Restore: `node scripts/json-to-sql.mjs backup/watchlog-YYYY-MM-DD-books.json`
→ paste the generated SQL into the Supabase SQL Editor.

## 📄 License

This project is under the **MIT** license.

You are free to:
- ✅ Use in personal projects
- ✅ Use in commercial projects
- ✅ Modify the code
- ✅ Distribute

Conditions:
- 📝 Include copy of the license

See [LICENSE](LICENSE.md) for more details.

## 🚀 Future Improvements

### Phase 2 - Export & Analytics ✅
- [x] CSV/JSON export functionality
- [x] Advanced filters (by year range, director, etc.)
- [x] Sort options (by rating, date added, etc.)

### Phase 3 - TV Series Support ✅
- [x] Separate `series` table in database
- [x] TMDB TV API integration
- [x] Series card component with seasons tracking
- [x] Series management (add, edit, delete, rate)
- [x] Search and filter for series
- [x] Track current season with progress bar
- [x] Consistent UI between movies and series
- [x] Recent updates sorting (by `updated_at`)
- [x] Display "Updated X hours ago" on cards (using `updated_at`)
- [x] Skeleton loading states during data fetch

### Phase 4 - Books Support ✅
- [x] Separate `books` table in database
- [x] Google Books API integration
- [x] Book card component with author/ISBN and pages
- [x] ISBN search capability (search and metadata lookup)
- [x] Books management (add, edit, delete, rate)

### Design & UX refresh ✅
- [x] Design tokens (palette, typography, breakpoints) in `tailwind.config.js`
- [x] Single primary action hierarchy and unified button/input styles
- [x] Replaced spinner with card skeletons
- [x] Toast notifications, error banner with retry, empty states with CTA
- [x] Accessible modal, keyboard rating slider and labelled icon buttons
- [x] Responsive `xs` breakpoint and mobile-friendly delete actions

### Phase 5 - Advanced Features
- [ ] Custom lists and collections
- [ ] Dark/Light theme toggle
- [ ] Change languaje
...

---

<div align="center">

[⬆️ Back to top](#ivans-watchlog)

</div>
