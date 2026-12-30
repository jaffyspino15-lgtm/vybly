# VYBLY — Shop the feeling.

A full-stack, mood-based contemporary women's fashion shopping platform built with **React + Vite + Tailwind CSS + Framer Motion** on the frontend, **Node.js + Express** on the backend, and **Supabase (PostgreSQL + Auth)** as the cloud database — with automatic **Local Demo Mode** fallback when running without Supabase credentials.

> **Live Production Deployments**
> - **Frontend (Vercel):** `https://frontend-wheat-eight-55.vercel.app`
> - **Backend API (Vercel):** `https://vybly-rose.vercel.app`
> - **Health Check:** `https://vybly-rose.vercel.app/api/health`
> - **Currency:** Indian Rupees (`₹`, `en-IN` formatting)

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Visual Identity, Logo & Color Palette](#2-visual-identity-logo--color-palette)
3. [Tech Stack](#3-tech-stack)
4. [System Architecture](#4-system-architecture)
5. [Detailed Feature Guide](#5-detailed-feature-guide)
6. [Catalog & Aesthetic Taxonomy](#6-catalog--aesthetic-taxonomy)
7. [Complete Folder Structure](#7-complete-folder-structure)
8. [How the Recommendation & Outfit Engine Works](#8-how-the-recommendation--outfit-engine-works)
9. [REST API Reference](#9-rest-api-reference)
10. [Database Schema & Migrations](#10-database-schema--migrations)
11. [Local Setup & Scripts](#11-local-setup--scripts)
12. [Environment Variables](#12-environment-variables)
13. [Production Deployment (Vercel + Supabase)](#13-production-deployment-vercel--supabase)
14. [Security & Data Integrity](#14-security--data-integrity)
15. [PowerPoint (PPT) Presentation Outline](#15-powerpoint-ppt-presentation-outline)
16. [Future Roadmap](#16-future-roadmap)

---

## 1. Project Overview

Traditional e-commerce forces shoppers to filter strictly by rigid categories ("black dress under ₹4,000"). **VYBLY** turns fashion discovery into a mood-first experience:

- **Shop by aesthetic blend** — Mix up to 3 moods (e.g., `60% Minimalist + 40% Classic`) to dynamically rank every product across the storefront.
- **Dress head-to-toe effortlessly** — Build complete outfits (Dress look or Top + Bottom separates) paired with shoes, bags, jewelry, and optional outerwear/eyewear under a target budget.
- **Train recommendations interactively** — Save, boost, or pass items in Style Discovery to refine your personal match scores.
- **Curate & check out end-to-end** — Lock favorites inside the Smart Bag, customize budgets, place simulated orders with Indian shipping/GST/UPI/Card/COD validation, and view order history.

---

## 2. Visual Identity, Logo & Color Palette

### Color System (Blush & Plum Editorial Palette)

| Role | Hex Code | Usage |
| :--- | :--- | :--- |
| **Background** | `#FFF5F7` | Primary page canvas, inputs, image frames |
| **Cards** | `#FCE4EC` | Product cards, filter panels, modals, footer |
| **Primary Buttons** | `#79536B` | Primary CTAs, active tabs, badges *(hover `#654359`)* |
| **Secondary Accents** | `#E8D5F0` | Active tags, chips, highlights, slider tracks |
| **Borders** | `#D9A5B5` | Crisp 1px hairline borders and dividers |
| **Text** | `#30242D` | Primary copy & headings *(muted `#654E5E`)* |

### Typography
- **Display / Headings:** `Cormorant Garamond` (Google Fonts — weights 400/500/600, regular & italic) for refined fashion-editorial character.
- **Interface / Body:** `Inter` (Google Fonts — weights 300/400/500/600) for crisp mobile and desktop readability.

### Custom Logo Identity
- **`VyblyMark`** (`frontend/src/components/VyblyLogo.jsx`): Custom geometric SVG **V monogram** with tapered ribbon curve, delicate hairline serif terminals, and subtle silk-arc detail. Scales cleanly from `16px` favicon to large displays without gradients or clutter.
- **`VyblyWordmark`**: Pairs `VyblyMark` with the wide-tracked `VYBLY` wordmark and optional tagline (*"Shop the feeling"*).
- **Favicon:** `frontend/public/favicon.svg` matching the monogram and `#FFF5F7` / `#D9A5B5` / `#79536B` palette.

---

## 3. Tech Stack

### Frontend (`/frontend`)
| Package | Version | Purpose |
| :--- | :--- | :--- |
| `react` / `react-dom` | `^18.3.1` | Component UI framework |
| `vite` | `^6.0.7` | Fast dev server & optimized production bundler |
| `react-router-dom` | `^6.28.1` | Client-side SPA routing |
| `tailwindcss` | `^3.4.17` | Utility-first styling with custom VYBLY design tokens |
| `framer-motion` | `^11.15.0` | Smooth hero transitions, modal animations, swipe deck motion |
| `lucide-react` | `^0.469.0` | Consistent minimalist outline iconography (zero emojis) |

### Backend (`/backend`)
| Package | Version | Purpose |
| :--- | :--- | :--- |
| `express` | `^4.21.2` | REST API server & middleware pipeline |
| `@supabase/supabase-js` | `^2.49.1` | PostgreSQL Data API & Supabase Auth integration |
| `cors` | `^2.8.5` | Strict origin allowlist & preflight handling |
| `dotenv` | `^16.4.7` | Environment variable loading |
| `multer` | `^1.4.5-lts.2` | Legacy multipart upload middleware |
| Node.js (ESM) | `>= 18` | Serverless-compatible backend (`export default app`) |

### Database & Hosting
- **Database & Auth:** Supabase PostgreSQL 17 with Row Level Security (RLS) and explicit Data API grants.
- **Hosting:** Two separate Vercel projects (frontend static SPA + backend Express serverless function).
- **Local Fallback:** JSON-backed `localStore.js` so the entire app works locally with zero external setup.

---

## 4. System Architecture

```mermaid
flowchart LR
  User["Browser (Desktop / Mobile)"]
  FE["Frontend: React + Vite + Tailwind\n(frontend-wheat-eight-55.vercel.app)"]
  BE["Backend: Express Serverless API\n(vybly-rose.vercel.app)"]
  DB["Supabase PostgreSQL + Auth\n(RLS + Least-Privilege Grants)"]
  Local["LocalStore JSON\n(Demo Mode Fallback)"]

  User -->|HTTPS| FE
  FE -->|"REST JSON + Bearer Token (CORS)"| BE
  BE -->|"If SUPABASE_* configured"| DB
  BE -->|"If no Supabase env vars"| Local
```

### Dual-Mode Design
1. **Supabase Mode (Production & Connected Dev):** Automatically activated when `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set. Uses real PostgreSQL tables and Supabase Auth JWT verification.
2. **Local Demo Mode (Offline / Quick Trial):** Automatically activated when Supabase keys are absent. Seeds 65 products, 6 curated edits, and a demo user (`demo@vybly.app` / `vybly123`) into `backend/.data/vybly-local-store.json`.

### Authentication Flow
- Uses `Authorization: Bearer <token>` stored in browser `localStorage` (`vybly_auth_token`).
- **Why Bearer tokens instead of cookies?** Frontend and backend live on different Vercel subdomains, so header-based tokens avoid third-party cookie blocking and CSRF issues cleanly.

---

## 5. Detailed Feature Guide

Every feature is live, responsive across desktop and mobile, and connected to the same active mood blend stored in `AppContext`.

### 5.1 Home Page (`/`)
- **Editorial Hero:** Features the custom fashion photography grid (`champagne-slip-dress.jpg` & `cream-shoulder-bag.jpg`), brand headline (*"Shop the feeling, dressed with quiet precision"*), primary CTAs, and **Active Blend card** linking directly to Vibe Mixer.
- **One-Tap Mood Selector:** 8 quick mood buttons right in the hero to re-tune recommendations across the site instantly.
- **Curated Wardrobe Departments:** Visual 4-column showcase for **Dresses**, **Shoes**, **Bags**, and **Jewelry**.
- **Top Picks For You:** Dynamically ranked 8-product grid responding live to the active mood blend.
- **Smart Styling Budget Strip:** Interactive slider (`₹4,000`–`₹25,000`) previewing an auto-assembled outfit with cohesion percentage and estimated total.
- **3-Pillar Studio Showcase:** Direct entry points to Outfit Studio, Vibe Mixer, and Style Discovery.
- **Head-to-Toe Stories:** Preview of 3 curated editorial edits.

### 5.2 Explore / Shop Catalog (`/explore`)
- **Full-Text Search:** Searches product name, brand, description, category, and aesthetic tags with debounced requests and inline **Clear (`X`)** button.
- **Category Filters:** `All Categories` plus `Dresses`, `Tops & Blouses`, `Bottoms`, `Outerwear`, `Shoes`, `Bags`, `Jewelry`, and `Eyewear`.
- **Mood Filter:** Filter by any of the 10 aesthetics, or toggle **Rank by active blend**.
- **Budget Controls:** Both a **Max Price slider** (`₹800`–`₹8,000`) and **Quick Price Chips** (`Any price`, `Under ₹2,000`, `Under ₹3,500`, `Under ₹5,000`).
- **Sorting:** Best Vibe Match, Featured, Price Low to High, Price High to Low, Top Rated.
- **Active Filter Chips:** Displays every active filter with one-click removal and a **Reset all** button.
- **URL Sync:** Filters persist in the query string (e.g. `/explore?category=dresses&maxPrice=3500`) for easy bookmarking and sharing.

### 5.3 Outfit Studio (`/outfit`) — *Whole Outfit Builder*
- **Two Modes:**
  - **Dress Look:** Dress + Shoes + Bag + Jewelry (+ optional Outerwear & Eyewear).
  - **Top + Bottom (Separates):** Top + Bottom + Shoes + Bag + Jewelry (+ optional Outerwear & Eyewear).
- **5 One-Tap Occasion Presets:**
  - *Evening Gala* (Dress, Minimalist × Sculptural, ₹14,000)
  - *Brunch Date* (Dress, Soft Girl × Romantic, ₹12,000)
  - *Chic Office* (Separates + Outerwear, Minimalist × Classic, ₹17,000)
  - *Weekend Escape* (Separates + Eyewear, Romantic × Nordic, ₹12,000)
  - *City Autumn* (Dress + Outerwear + Eyewear, Classic × Cozy, ₹19,000)
- **Slot Toggles:** Turn **Outerwear layer** and **Eyewear** on or off dynamically.
- **Lock / Unlock Pieces:** Lock any item you love; shuffling replaces only unlocked slots.
- **Swap Modal with Live Search:** Click **Swap** on any slot to browse all alternatives ranked by vibe match and filter by keyword, color, style, or brand.
- **Real Budget Optimization:** Adjust the budget slider (`₹6,000`–`₹30,000`). The backend reserves real minimum prices for every remaining slot so totals stay accurately inside budget.
- **One-Click Add Full Look:** Batches all outfit pieces into the Shopping Bag (preserving locked states) with a single confirmation toast.
- **Live Color Story & Cohesion Score:** Displays the outfit's extracted hex palette and average vibe match percentage.

### 5.4 Vibe Mixer (`/mixer`)
- **5 One-Tap Formula Presets:** *Soft Minimal*, *After Dark*, *Romantic Day*, *Nordic Calm*, *Classic Tailored*, plus **Reset**.
- **Interactive Blending:** Pick up to **3 aesthetics** and adjust relative weight sliders; percentages automatically normalize to `100%`.
- **Live Product Preview:** Debounced instant re-ranking of the top 8 matching pieces as you drag sliders.
- **Direct Workflow Buttons:** Apply live blend globally, jump straight to **Style Outfit**, or **Build Bag** with the formula.
- **Save & Manage Formulas:** Signed-in users can name, save, reload, and delete custom vibe formulas synced to Supabase (`vibe_blends` table).

### 5.5 Style Discovery (`/swipe`)
- **Card-Stack Taste Trainer:** Interactive Framer Motion card deck showing image, match percentage, color dots, brand, price, description, and match reason.
- **Department Filter:** Focus the deck on `All`, `Dresses`, `Shoes`, `Bags`, `Jewelry`, or `Outerwear`.
- **Multiple Input Methods:**
  - **Tap buttons:** Undo, Pass, More Like This, Save to Favorites.
  - **Keyboard shortcuts:** `←` Pass · `↑` More like this · `→` Save · `Z` / `Backspace` Undo.
- **Guest-Friendly:** Unauthenticated visitors can browse and pass freely; saving or boosting gently prompts sign-in.
- **Personalization Feedback Loop:** Recording `love` (+1.0), `more_like_this` (+1.4), or `skip` (-0.7) automatically saves to favorites (on love) and recalculates the user's **Learned Taste Profile**, influencing match scores across the entire app.

### 5.6 Curated & Personal Edits (`/collections` & `/collections/:slug`)
- **Filter Tabs:** `All`, `Editorial` (6 built-in curated sets), and `My Edits` (user-created capsules).
- **Create Personal Edits:** Signed-in users can create, bookmark, and delete custom collections tagged with up to 3 moods.
- **Edit Detail View:** Displays cover photography, mood chips, color palette swatches, full-set price, individual product cards, **Bookmark**, and one-click **Add Full Edit to Bag**.

### 5.7 Product Detail Page (`/products/:slug`)
- Large `3:4` fashion photography, brand, category, star rating & review count.
- **Match Score & Aesthetic Breakdown Bars:** Visual horizontal meters showing exact percentage alignment with top aesthetic tags.
- **Color Palette Swatches & Materials:** Exact hex codes and fabric/material details.
- **Actions:** Add to Bag, Add & **Lock** in Smart Bag, Save to Favorites.
- **Harmonious Recommendations:** Automatically computes and shows the 4 closest matching peer products using the item's own aesthetic tags and color palette.

### 5.8 Smart Vibe Bag / Cart (`/cart`)
- **Guest Smart Preview:** Shows an auto-built live bag preview even before signing in.
- **Lock Items:** Lock must-have pieces and click **Rebuild Smart Bag** to auto-fill complementary slots within your remaining budget.
- **Budget Progress Bar:** Visual spending tracker (`₹2,000`–`₹30,000`) showing exact spent vs. remaining (or over-budget warning).
- **Full Item Controls:** Quantity `+`/`-`, lock/unlock toggle, individual delete, and **Clear Unlocked**.
- **Setup Harmony Meter:** Displays average aesthetic cohesion and combined palette.

### 5.9 Checkout & Order History (`/checkout`)
- **3-Step Guided Flow:**
  1. **Shipping:** Full name, validated 10-digit Indian mobile number, email, street address, city, state dropdown, 6-digit PIN code validation, and optional delivery note.
  2. **Payment (Simulated Demo):** Choice of **UPI** (GPay/PhonePe/Paytm), **Credit/Debit Card**, or **Cash on Delivery (COD)**.
  3. **Review & Confirm:** Full item list, address summary, payment method, and server-verified pricing.
- **Server-Side Pricing Calculation:**
  - Free delivery on orders over `₹2,999` (otherwise flat delivery fee).
  - GST (`5%`) calculated accurately on the backend (`computeOrderTotals`).
- **Order Confirmation:** Generates unique order number, estimated delivery date, snapshot of every purchased item, and clears the cart.

### 5.10 Account & Profile (`/profile`)
- **4 Clean Tabs:**
  - **Favorites:** Saved products grid.
  - **Orders:** Complete order history with status chips, item snapshots, delivery address, and totals.
  - **Saved Blends:** One-click activate or delete saved Vibe Mixer formulas.
  - **Settings:** Edit display name, bio, and preferred default budget (`₹`).

> **Note:** The legacy Moodboards feature was removed from the navigation, UI, and client API to keep VYBLY focused, fast, and streamlined. `/moodboards` redirects cleanly to `/outfit`.

---

## 6. Catalog & Aesthetic Taxonomy

### 8 Contemporary Western Departments (`65` Verified Products)
| Category | Slug | Slot Type | Count | Highlights |
| :--- | :--- | :--- | :---: | :--- |
| **Dresses** | `dresses` | `dress` | 15 | Satin slip, black corset, oatmeal knit, evening gowns, cocktail mini, wrap maxi, tulle |
| **Shoes** | `shoes` | `shoes` | 13 | Blush ballet flats, patent Mary Janes, strappy kitten heels, ankle boots, pumps, sneakers |
| **Bags** | `bags` | `bag` | 10 | Cream baguette shoulder bag, quilted crossbody, woven leather tote, satchels, rattan bag |
| **Jewelry** | `jewelry` | `jewelry` | 9 | 18k gold hoops, pearl strand necklace, tennis bracelet, sapphire/heart drops, halo ring |
| **Outerwear** | `outerwear` | `outerwear` | 7 | Ivory tailored blazer, camel trench, plaid coat, moto jacket, bomber, utility jacket |
| **Bottoms** | `bottoms` | `bottom` | 4 | Black mini skirt, dusty blush trousers, patched straight jeans, cream ruffle midi skirt |
| **Eyewear** | `eyewear` | `accessory` | 4 | Gold round sunglasses, matte black classics, blush cat-eyes, tortoise opticals |
| **Tops & Blouses** | `tops` | `top` | 3 | Ivory tie-front linen blouse, daisy-embroidered shirt, cream open-knit top |

Every single product image (8 local studio photographs in `frontend/public/images/catalog/` + 57 verified HTTPS Unsplash photos) was **visually inspected** to guarantee:
- Accurate match between product name, color, material, category, and photo.
- **Zero duplicate** image URLs across products.
- **100% HTTP 200** availability.

### 10 Aesthetic Tags
`Cozy` · `Edgy` · `Minimalist` · `Romantic` · `Y2K` · `Classic` · `Soft Girl` · `Sculptural` · `Vintage` · `Nordic`

*(Internal database slugs remain stable for backward compatibility: `cozy`, `cyberpunk`, `minimalist`, `cottagecore`, `y2k`, `dark-academia`, `soft-girl`, `futuristic`, `vintage`, `scandinavian`.)*

### 6 Curated Editorial Edits
1. **Quiet Evening Edit** — Champagne satin, strappy sandals & sculptural gold
2. **After Dark Tailoring** — Black satin corset, patent Mary Janes & silver sparkle
3. **Soft Ballet Morning** — Blush satin flats, tulle sleeves & delicate pearls
4. **Nordic Knit Layers** — Oatmeal rib knit, camel wool & minimal leather
5. **Riviera Weekend** — Rose wrap maxi, woven rattan & sunlit frames
6. **City Autumn Capsule** — Burgundy corduroy, plaid wool & espresso boots

---

## 7. Complete Folder Structure

```text
vybly/
├── package.json                       # Root workspace scripts (install:all, dev, build)
├── README.md                          # Complete documentation & PPT guide
├── .env.example                       # Root env reference
├── .gitignore                         # Ignores node_modules, .env, dist, .data
│
├── scripts/
│   └── dev.mjs                        # Runs backend (4000) + frontend (5173) concurrently
│
├── frontend/                          # React 18 + Vite 6 + Tailwind CSS 3 SPA
│   ├── index.html                     # Loads Cormorant Garamond & Inter fonts + favicon
│   ├── package.json                   # Frontend dependencies & scripts
│   ├── vite.config.js                 # Dev proxy (/api -> localhost:4000) & build config
│   ├── tailwind.config.js             # Custom VYBLY blush-plum tokens & typography
│   ├── postcss.config.js              # PostCSS Tailwind + Autoprefixer config
│   ├── vercel.json                    # SPA rewrite rule (/(.*) -> /index.html)
│   ├── .env.example                   # Frontend public env template
│   ├── .env.production                # Production VITE_API_URL=https://vybly-rose.vercel.app
│   ├── public/
│   │   ├── favicon.svg                # Custom architectural V monogram favicon
│   │   └── images/
│   │       └── catalog/               # 8 optimized 800×1067 editorial studio product photos
│   │           ├── black-corset-dress.jpg
│   │           ├── black-mary-janes.jpg
│   │           ├── blush-ballet-flats.jpg
│   │           ├── champagne-slip-dress.jpg
│   │           ├── cream-shoulder-bag.jpg
│   │           ├── gold-hoop-earrings.jpg
│   │           ├── ivory-strappy-sandals.jpg
│   │           └── oatmeal-knit-dress.jpg
│   └── src/
│       ├── main.jsx                   # React root + BrowserRouter + AppProvider
│       ├── App.jsx                    # Route definitions & layout shell
│       ├── index.css                  # Tailwind layers, palette styles & range sliders
│       ├── context/
│       │   └── AppContext.jsx         # Global state (user, cart, favorites, blend, toast)
│       ├── lib/
│       │   ├── api.js                 # Centralized API client & Bearer token handling
│       │   └── color.js               # Blend normalization, gradients & INR formatter
│       ├── components/
│       │   ├── Navbar.jsx             # Sticky header, custom logo, mobile drawer, bag badge
│       │   ├── Footer.jsx             # Sitemap links, wordmark & live connection status
│       │   ├── VyblyLogo.jsx          # Custom VyblyMark & VyblyWordmark SVG components
│       │   ├── ProductCard.jsx        # 3:4 portrait card with match badge & quick add
│       │   ├── AestheticIcon.jsx      # Lucide icon mapper for the 10 aesthetics
│       │   ├── AuthModal.jsx          # Sign in / Sign up / Demo modal
│       │   └── Toast.jsx              # Animated bottom notification toast
│       └── pages/
│           ├── HomePage.jsx           # Hero, departments, top picks, budget preview, edits
│           ├── ExplorePage.jsx        # Search, category/mood/price filters, sort & URL sync
│           ├── ProductDetailPage.jsx  # Full specs, match bars, lock/add, paired products
│           ├── OutfitBuilderPage.jsx  # Whole Outfit Studio with presets, lock & swap modal
│           ├── VibeMixerPage.jsx      # 3-aesthetic formula mixer, presets & saved blends
│           ├── SwipeDiscoveryPage.jsx # Card-stack taste trainer + keyboard/undo controls
│           ├── CollectionsPage.jsx    # Curated & personal edits with filter tabs
│           ├── CollectionDetailPage.jsx # Full edit view + one-click add-all-to-bag
│           ├── CartPage.jsx           # Smart Vibe Bag, locks, budget bar & auto-rebuild
│           ├── CheckoutPage.jsx       # 3-step INR checkout (shipping, payment, review)
│           └── ProfilePage.jsx        # Favorites, Orders, Saved Blends & Settings tabs
│
├── backend/                           # Node.js ESM + Express 4 REST API
│   ├── package.json                   # Backend dependencies & scripts
│   ├── vercel.json                    # Vercel serverless rewrite (/(.*) -> /api/index.js)
│   ├── .env.example                   # Backend env template (secrets stay server-side!)
│   ├── api/
│   │   └── index.js                   # Vercel serverless entry point exporting Express app
│   └── src/
│       ├── index.js                   # Express app, strict CORS, health route & mounts
│       ├── config/
│       │   ├── env.js                 # Parses env vars, strict CORS allowlist & Vercel flag
│       │   └── supabase.js            # Initializes Supabase admin/service client
│       ├── middleware/
│       │   └── auth.js                # requireAuth & optionalAuth Bearer JWT middleware
│       ├── routes/
│       │   ├── auth.js                # /api/auth/* (signup, login, demo, me, profile)
│       │   ├── catalog.js             # /api/catalog/meta, /api/products/*
│       │   ├── collections.js         # /api/collections/* (CRUD + bookmark)
│       │   ├── user.js                # /api/favorites/*, /api/vibe-blends/*
│       │   ├── cart.js                # /api/cart/* (smart-preview, smart-build, items)
│       │   ├── discovery.js           # /api/discovery/* (deck + swipe feedback)
│       │   ├── outfit.js              # /api/outfit/* (build + slot alternatives)
│       │   ├── orders.js              # /api/orders/* (preview-totals, checkout, history)
│       │   └── moodboards.js          # Legacy backend endpoint (UI removed)
│       ├── services/
│       │   ├── authService.js         # Password hashing/verification & Supabase Auth bridge
│       │   ├── dataService.js         # Unified Supabase / LocalStore data access layer
│       │   └── recommendationService.js # Vibe scoring, outfit builder & smart cart engine
│       ├── data/
│       │   └── seedData.js            # Canonical 8 categories, 10 aesthetics, 65 products, 6 edits
│       ├── store/
│       │   └── localStore.js          # JSON file persistence for Local Demo Mode
│       ├── utils/
│       │   ├── colorUtils.js          # RGB/hex palette similarity math
│       │   └── helpers.js             # normalizeBlend, slugify, roundMoney, makeId
│       └── scripts/
│           └── generateSeedSql.js     # Generates supabase/seed.sql from seedData.js
│
└── supabase/                          # PostgreSQL schema & seed scripts
    ├── seed.sql                       # Generated idempotent SQL seed (synced to seedData.js)
    └── migrations/
        ├── 001_initial_schema.sql     # Core tables, RLS policies & auth profile trigger
        ├── 002_harden_security_and_indexes.sql # Revokes public execute, FK indexes
        ├── 003_grant_table_privileges.sql      # Explicit least-privilege Data API grants
        └── 004_orders_and_inr.sql     # orders & order_items tables + ₹12,000 defaults
```

---

## 8. How the Recommendation & Outfit Engine Works

Implemented in `backend/src/services/recommendationService.js`:

1. **Weighted Vibe Scoring (`computeVibeScore`)**
   - Multiplies each product's aesthetic tag weight (`0.0`–`1.0`) by the user's normalized blend percentage (e.g., `60% Minimalist + 40% Soft Girl`).
   - Adds optional **color palette harmony** (`paletteSimilarity` via RGB distance).
   - Incorporates **personalization affinity** learned from Style Discovery (`love` = `+1.0`, `more_like_this` = `+1.4`, `skip` = `-0.7`).
   - Adds a subtle quality bonus based on product rating, clamps to `12%–99%`, and produces human-readable match reasons (e.g. `Matches Minimalist × Soft Girl`).

2. **Smart Outfit Assembly (`buildSmartOutfit`)**
   - Supports `dress` mode and `separates` mode, plus optional `outerwear` and `accessory` toggles.
   - Places **locked slots first** and subtracts their prices from the target budget.
   - For each remaining slot, calculates a **real minimum price reserve** for the slots still unfilled after it, guaranteeing balanced budget allocation across the entire look.
   - Excludes recently shuffled items when possible so clicking **Shuffle Unlocked** yields fresh combinations.

3. **Smart Vibe Bag (`buildSmartCart`)**
   - Preserves all locked items.
   - Fills distinct lifestyle slots (`dress`, `shoes`, `bag`, `jewelry`, `accessory`, `outerwear`) with highest-scoring pieces fitting remaining budget.
   - If budget remains, adds bonus complementary pieces up to 6 total items.

---

## 9. REST API Reference

Base URL: `http://localhost:4000` (local) · `https://vybly-rose.vercel.app` (production)

### Health & Catalog
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/` | Public | Service status & CORS diagnostics |
| `GET` | `/api/health` | Public | Mode (`supabase` / `local-demo`), allowed origins, status |
| `GET` | `/api/catalog/meta` | Public | All categories and aesthetic tags |
| `GET` | `/api/products` | Optional | Query params: `search`, `category`, `aesthetic`, `slot`, `minPrice`, `maxPrice`, `sort`, `blend`, `palette` |
| `GET` | `/api/products/:idOrSlug` | Optional | Single product details + 4 related pieces |

### Auth & Profile
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/signup` | Public | Create user account (returns JWT + user profile) |
| `POST` | `/api/auth/login` | Public | Authenticate email/password (returns JWT + user profile) |
| `POST` | `/api/auth/demo` | Public | Sign into pre-seeded demo account (Local Demo Mode) |
| `GET` | `/api/auth/me` | Required | Current authenticated user profile |
| `PATCH` | `/api/auth/profile` | Required | Update display name, bio, budget, or active blend |

### Outfit Studio & Vibe Mixer
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/outfit/build` | Optional | Build full outfit (`mode`, `budget`, `blend`, `lockedSlots`, `excludeIds`, `includeOuterwear`, `includeAccessory`) |
| `GET` | `/api/outfit/alternatives/:slot` | Optional | Ranked alternative pieces for swapping a slot |
| `GET` | `/api/favorites` | Required | List saved favorite products |
| `POST` | `/api/favorites/toggle` | Required | Toggle favorite status (`{ productId }`) |
| `GET` | `/api/vibe-blends` | Required | List user's saved mood formulas |
| `POST` | `/api/vibe-blends` | Required | Save a new formula (`{ name, blend }`) |
| `DELETE` | `/api/vibe-blends/:id` | Required | Delete a saved formula |

### Style Discovery & Collections
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/discovery/deck` | Optional | Ranked card deck + learned taste stats |
| `POST` | `/api/discovery/feedback` | Required | Record `love`, `more_like_this`, or `skip` |
| `GET` | `/api/collections` | Optional | List curated + user-owned personal edits |
| `GET` | `/api/collections/:idOrSlug` | Optional | Edit details + resolved product items |
| `POST` | `/api/collections` | Required | Create a personal edit |
| `DELETE` | `/api/collections/:id` | Required | Delete a personal edit |
| `POST` | `/api/collections/:id/save` | Required | Bookmark / unbookmark an edit |

### Smart Bag & Orders
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/cart/smart-preview` | Optional | Public budget-aware cart preview |
| `GET` | `/api/cart` | Required | Current user's cart with totals & cohesion |
| `PATCH` | `/api/cart/budget` | Required | Update target cart budget |
| `POST` | `/api/cart/items` | Required | Add or update item in cart |
| `PATCH` | `/api/cart/items/:productId` | Required | Update quantity or lock status |
| `DELETE` | `/api/cart/items/:productId` | Required | Remove item from cart |
| `DELETE` | `/api/cart/clear?keepLocked=true` | Required | Clear all or only unlocked items |
| `POST` | `/api/cart/smart-build` | Required | Auto-fill remaining budget keeping locked items |
| `GET` | `/api/orders/preview-totals` | Required | Server-side subtotal, shipping, GST (5%), total |
| `GET` | `/api/orders` | Required | List user's order history |
| `GET` | `/api/orders/:id` | Required | Single order details |
| `POST` | `/api/orders/checkout` | Required | Validate shipping/payment, create order & clear cart |

---

## 10. Database Schema & Migrations

All tables live in Supabase PostgreSQL (`public` schema) with **RLS enabled**:

| Table | Purpose | Key Notes |
| :--- | :--- | :--- |
| `profiles` | User display name, bio, preferred budget, active blend | Auto-created via trigger on `auth.users` signup |
| `categories` | 8 fashion departments | `products.category_id` uses `ON DELETE RESTRICT` |
| `aesthetic_tags` | 10 mood/aesthetic definitions & palette colors | Ranked via `sort_order` |
| `products` | 65 verified items with INR price, images, palettes, materials | `slot_type` drives Outfit Studio & Smart Bag |
| `product_aesthetic_tags` | Many-to-many product ↔ aesthetic weights (`0`–`1`) | Indexed for fast scoring |
| `favorites` | User-saved products | Cascading delete on product removal |
| `carts` / `cart_items` | Per-user budget & items with `is_locked` flag | Unique `(cart_id, product_id)` |
| `vibe_blends` | Saved custom 3-mood formulas | Stores normalized JSON blend + gradient |
| `collections` / `collection_products` | Editorial & personal capsule edits | `is_curated` distinguishes editorial vs user sets |
| `saved_collections` | Bookmarked edits per user | RLS scoped to owner |
| `discovery_feedback` | Swipe actions (`love`, `skip`, `more_like_this`) | Drives personalized affinity boost |
| `orders` / `order_items` | Historical orders & immutable item snapshots | `order_items.product_id` uses **`ON DELETE SET NULL`** so catalog updates never lose order history |

### Updating Seed Data
Whenever you edit `backend/src/data/seedData.js`, regenerate `supabase/seed.sql` using:

```bash
node backend/src/scripts/generateSeedSql.js
```

---

## 11. Local Setup & Scripts

### Prerequisites
- Node.js `>= 18`
- npm `>= 9`

### Install & Run Both Servers Together
```bash
npm run install:all    # Installs backend + frontend dependencies
npm run dev            # Runs backend (http://localhost:4000) + frontend (http://localhost:5173)
```
Press **`Ctrl + C`** once to cleanly stop both backend and frontend processes.

### Individual Scripts
| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts backend + frontend together with colorized logs (`scripts/dev.mjs`) |
| `npm run dev:backend` | Starts Express API with `node --watch` on port `4000` |
| `npm run dev:frontend` | Starts Vite dev server on port `5173` (proxies `/api` → `4000`) |
| `npm run build` | Compiles production frontend bundle into `frontend/dist/` |
| `npm run start:backend` | Starts backend in standard Node mode |

### Local Demo Credentials (when running without Supabase)
- Click **Try Demo Account** inside the Sign In modal (`demo@vybly.app` / `vybly123`), pre-seeded with favorites, saved blends, and sample bag items.

---

## 12. Environment Variables

Never commit `.env` files or expose backend secrets (`SUPABASE_SERVICE_ROLE_KEY`, `DEMO_AUTH_SECRET`, DB passwords) in frontend code.

### Backend (`backend/.env` / Vercel Backend Project)
| Variable | Example / Production Value | Required |
| :--- | :--- | :---: |
| `PORT` | `4000` | Local only |
| `FRONTEND_URL` | `https://frontend-wheat-eight-55.vercel.app` | Yes (CORS) |
| `SUPABASE_URL` | `https://<project-ref>.supabase.co` | Supabase mode |
| `SUPABASE_ANON_KEY` | `<your-anon-key>` | Supabase mode |
| `SUPABASE_SERVICE_ROLE_KEY` | `<your-service-role-key>` *(server-only!)* | Supabase mode |
| `DEMO_AUTH_SECRET` | Random long string | Local Demo Mode |

### Frontend (`frontend/.env` / Vercel Frontend Project)
| Variable | Example / Production Value | Required |
| :--- | :--- | :---: |
| `VITE_API_URL` | Local: `/api` · Prod: `https://vybly-rose.vercel.app` | Yes |

*(Note: `frontend/.env.production` sets `VITE_API_URL=https://vybly-rose.vercel.app` as the build-time default.)*

---

## 13. Production Deployment (Vercel + Supabase)

VYBLY deploys as **two independent Vercel projects** connected to the same Git repository:

1. **Backend Project (`vybly-rose`):**
   - Root Directory: `backend`
   - `backend/vercel.json` routes all requests to `backend/api/index.js` (serverless Express entry point).
   - Set env vars: `FRONTEND_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
2. **Frontend Project (`frontend-wheat-eight-55`):**
   - Root Directory: `frontend`
   - Build Command: `npm run build` · Output Directory: `dist`
   - `frontend/vercel.json` rewrites SPA routes to `/index.html`.
   - Set env var: `VITE_API_URL=https://vybly-rose.vercel.app`.
3. **Verify Production:**
   - Open `https://vybly-rose.vercel.app/api/health` → confirm `"ok": true`, `"mode": "supabase"`, and `"corsConfiguredFromEnv": true`.
   - Open `https://frontend-wheat-eight-55.vercel.app` → confirm catalog loads, images render, filters work, and sign-in/cart/checkout operate smoothly.

---

## 14. Security & Data Integrity

- **Row Level Security (RLS)** enabled on every Supabase table.
- **Explicit Least-Privilege Grants** (`003_grant_table_privileges.sql`) compatible with PostgreSQL 17 Data API rules.
- **Server-Only Secrets:** `SUPABASE_SERVICE_ROLE_KEY` never enters the Vite frontend bundle.
- **Strict CORS Allowlist:** Only configured `FRONTEND_URL` origins and local dev origins receive `Access-Control-Allow-Origin` headers (including on `OPTIONS` preflight, `401`, and `404` responses).
- **Order History Protection:** `order_items` store immutable price/name/image snapshots and use `ON DELETE SET NULL` for `product_id`.
- **Hardened DB Functions:** `002_harden_security_and_indexes.sql` revokes public `EXECUTE` privileges and adds covering foreign-key indexes.

---

## 15. PowerPoint (PPT) Presentation Outline

Use this ready-made **12-slide structure** to present VYBLY clearly in class, demos, or reviews:

1. **Slide 1 — Title Slide**
   - *VYBLY — Shop the feeling.*
   - Subtitle: Mood-Based Contemporary Women's Fashion Platform
   - Visual: Hero screenshot + custom V monogram logo + blush/plum palette swatches.
2. **Slide 2 — Problem Statement**
   - Traditional shopping relies on rigid category/price filters.
   - Shoppers struggle to assemble cohesive head-to-toe outfits within a budget.
   - Poor visual inspiration leads to decision fatigue.
3. **Slide 3 — Our Solution: VYBLY**
   - Mood-first fashion discovery using aesthetic blending.
   - Automated complete outfit builder & budget-aware Smart Bag.
   - Editorial design featuring 65 visually verified products in INR (`₹`).
4. **Slide 4 — Brand Identity & UI/UX Design**
   - Custom architectural `V` monogram logo & favicon.
   - Typography pairing: `Cormorant Garamond` (editorial display) + `Inter` (clean UI).
   - Palette showcase: `#FFF5F7`, `#FCE4EC`, `#79536B`, `#E8D5F0`, `#D9A5B5`, `#30242D`.
5. **Slide 5 — System Architecture**
   - Include the Mermaid diagram from Section 4 (React/Vite → Express Serverless API → Supabase PostgreSQL + Auth).
   - Highlight dual-mode capability (Supabase Cloud vs. Local Demo Mode).
6. **Slide 6 — Key Feature: Vibe Mixer & Explore**
   - Blend up to 3 moods (e.g., *Soft Minimal*, *After Dark*).
   - Real-time product re-ranking, quick price chips, search, URL-synced filters.
   - Screenshot: Vibe Mixer sliders + Explore grid.
7. **Slide 7 — Key Feature: Outfit Studio (Whole Outfit Builder)**
   - Dress Look vs. Top + Bottom separates + Outerwear & Eyewear toggles.
   - 5 one-tap Occasion Presets, lock/unlock favorite slots, live search swap modal.
   - Real per-slot minimum price reserve algorithm keeping looks inside budget.
8. **Slide 8 — Key Feature: Style Discovery & Curated Edits**
   - Card-stack swipe deck with keyboard shortcuts (`←`, `↑`, `→`, `Z` undo) & department filters.
   - Feedback loop (`love` / `more_like_this` / `skip`) trains personalized scores.
   - 6 editorial edits + user-created personal capsule collections.
9. **Slide 9 — Key Feature: Smart Bag & End-to-End Checkout**
   - Lock preferred pieces and auto-fill the rest under budget.
   - 3-step INR checkout (Shipping validation → UPI/Card/COD → Review & Confirmation).
   - Order history with GST (5%) calculation and free delivery above `₹2,999`.
10. **Slide 10 — Database Design & API Architecture**
    - Highlight core tables (`products`, `aesthetic_tags`, `product_aesthetic_tags`, `carts`, `orders`, `order_items`, `discovery_feedback`).
    - Mention RLS, explicit grants, and immutable order snapshots.
11. **Slide 11 — Security, Testing & Cloud Deployment**
    - Separate Vercel frontend & backend projects with strict CORS allowlist & Bearer JWT auth.
    - Verified metrics: 65 unique products, 0 duplicate/broken images, 22 backend JS files syntax-checked, production build passed (`1958` modules).
12. **Slide 12 — Future Roadmap & Conclusion**
    - Real payment gateway (Razorpay), size/fit recommendations, AI outfit image try-on, multi-brand inventory & wishlist price alerts.
    - Live demo link + Q&A.

---

## 16. Future Roadmap

- Real payment gateway integration (Razorpay / Stripe India).
- Size guide, stock inventory tracking, and variant selection (size & colorways).
- AI visual search ("Upload a dress photo to find similar styles").
- Admin dashboard for managing catalog items, edits, and order fulfillment status.
- Email order confirmations and wishlist price-drop alerts.
