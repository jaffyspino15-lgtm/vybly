# VYBLY — Shop the feeling.

AI-inspired mood-based shopping studio built with **React + Vite + Tailwind + Framer Motion** and **Express + Supabase (with automatic Local Demo Mode)**.

## Features
- **Vibe Mixer** (`/mixer`) — Blend up to 3 aesthetics with live percentage sliders and instant re-ranking of 44 products.
- **Moodboard Studio** (`/moodboards`) — Compose inspiration boards, upload your own photos (auto-extracted hex palettes via canvas), and match products by color harmony.
- **Swipe Discovery** (`/swipe`) — Train your taste profile with Love, Skip, and More-Like-This reactions.
- **Smart Vibe Cart** (`/cart`) — Lock favorite pieces, set a target budget, and auto-fill a cohesive setup under budget.
- **Curated & Personal Collections** (`/collections`) — Browse editorial sets, bookmark favorites, or build your own capsules.
- **Explore Catalog** (`/explore`) — Search, filter by category/aesthetic/price, and rank by your active blend.
- **Profiles & Auth** (`/profile`) — Sign up, sign in, or click **Try Demo Account** (`demo@vybly.app` / `vybly123`) in Local Demo Mode.

## Quick Start (Local Demo Mode)
No Supabase credentials are required to run VYBLY locally.

```bash
npm run install:all
npm run dev           # Starts backend (4000) + frontend (5173) together
```

Or run them separately:

```bash
npm run dev:backend   # http://localhost:4000
npm run dev:frontend  # http://localhost:5173
```

## Connecting Supabase (Optional)
1. Run [supabase/migrations/001_initial_schema.sql](supabase/migrations/001_initial_schema.sql) and [supabase/seed.sql](supabase/seed.sql) in your Supabase SQL editor.
2. Copy `backend/.env.example` to `backend/.env` and fill in `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
3. Restart the backend — it automatically switches from Local Demo Mode to Supabase PostgreSQL + Storage.
