# TEMURLANG CHESS

**Think. Move. Conquer.**

An international, luxury black-and-gold (`#0B0B0F` & `#D4AF37`) chess platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase** (Auth, PostgreSQL, RLS, Realtime, Presence), **chess.js**, and **Stockfish 16 WASM**.

---

## Key Features

- **Play Chess (`/play`)**
  - **Vs Stockfish 16 AI**: 4 difficulty levels (Beginner, Intermediate, Advanced, Expert) powered by Stockfish WebAssembly Web Worker with deterministic minimax fallback.
  - **Local 2-Player**: Pass-and-play with timers, increments, undo, restart, and board flip.
  - **Online Matchmaking**: Real-time Elo-paired matchmaking queue via Supabase RPC + Realtime.
  - **Private Rooms**: Create 6-character invite codes, share room links (`/play?room=CODE`), live move sync, draw offers, resignation, timeout detection, and online Presence indicators.
  - **Full FIDE Rules**: Castling, en passant, pawn promotion modal, check/checkmate, stalemate, threefold repetition, insufficient material, 50-move rule, synthesized Web Audio sound effects.
- **Chess Academy (`/learn`)**
  - Beginner, Intermediate, and Advanced lessons, classical openings, tactical puzzles, daily challenge, hints, interactive board verification, and progress tracking.
- **Tournaments (`/tournaments`)**
  - Tournament listings, tournament details, registration/withdrawal, participants, and standings.
- **Leaderboard & Profiles (`/leaderboard`, `/profile`, `/profile/[username]`)**
  - Global Elo rankings, player search, tier filters, win/loss/draw stats, achievements, recent games, and player reporting.
- **Settings (`/settings`)**
  - Language switcher (**Uzbek**, **English**, **Russian**), **Dark / Light** interface themes, **4 Board Themes**, **3 Piece Themes**, and Sound controls.
- **Admin Command Center (`/admin`)**
  - Protected role-based (`admin` / `moderator`) dashboard for user management (roles & bans), tournament creation/status management, platform statistics, and moderation reports.
- **SEO & Mobile-First Architecture**
  - Responsive layouts + touch-friendly drag/tap chessboard + mobile bottom navigation + PWA manifest + `sitemap.xml` + `robots.txt` + `capacitor.config.ts` ready for Android & iOS packaging.

---

## Project Folder Structure

```text
c:\chess1
├── public/
│   └── stockfish/                  # Stockfish 16 JS + WASM worker assets (auto-copied on postinstall)
├── scripts/
│   └── copy-stockfish.mjs          # Copies Stockfish worker assets into public/stockfish
├── src/
│   ├── app/
│   │   ├── admin/page.tsx          # Secure Admin Panel
│   │   ├── auth/
│   │   │   ├── callback/route.ts   # Supabase OAuth / email verification callback
│   │   │   ├── login/page.tsx      # Email sign-in
│   │   │   └── register/page.tsx   # Account registration
│   │   ├── leaderboard/page.tsx    # Global player rankings
│   │   ├── learn/page.tsx          # Interactive Chess Academy
│   │   ├── play/page.tsx           # Play Arena (AI, Local, Online, Private)
│   │   ├── profile/
│   │   │   ├── page.tsx            # Protected user profile
│   │   │   └── [username]/page.tsx # Public player profile & report action
│   │   ├── settings/page.tsx       # Multi-language, theme, board, piece, sound settings
│   │   ├── tournaments/
│   │   │   ├── page.tsx            # Tournament listing
│   │   │   └── [id]/page.tsx       # Tournament details, registration & standings
│   │   ├── apple-icon.svg          # Apple touch icon
│   │   ├── globals.css             # Obsidian & Gold design tokens
│   │   ├── icon.svg                # Custom King+Crown SVG favicon
│   │   ├── layout.tsx              # Root layout, fonts, metadata, navigation shell
│   │   ├── manifest.ts             # PWA manifest
│   │   ├── page.tsx                # Server-rendered Home Page (live stats & tournaments)
│   │   ├── robots.ts               # robots.txt
│   │   └── sitemap.ts              # sitemap.xml
│   ├── components/
│   │   ├── brand/TemurLangLogo.tsx # Custom King + Crown SVG logo
│   │   ├── chess/
│   │   │   ├── ChessBoard.tsx      # Touch & mouse interactive board + promotion modal
│   │   │   ├── ChessPieces.tsx     # Themed SVG Staunton pieces
│   │   │   └── PlayArena.tsx       # Full game controller & Supabase Realtime sync
│   │   ├── home/HomeClient.tsx     # Luxury Home UI
│   │   ├── layout/                 # Navbar, MobileBottomNav, Footer
│   │   └── providers/AppProvider.tsx
│   ├── lib/
│   │   ├── academy/curriculum.ts   # Verified lessons, openings & tactical puzzles
│   │   ├── chess/
│   │   │   ├── rules.ts            # FIDE outcome, captures, clock & notation helpers
│   │   │   └── sound.ts            # Web Audio API sound synthesizer
│   │   ├── engine/
│   │   │   ├── fallbackEngine.ts   # Minimax + alpha-beta fallback engine
│   │   │   └── stockfishEngine.ts  # Stockfish 16 WASM Web Worker UCI controller
│   │   ├── i18n/translations.ts    # English, Uzbek, and Russian dictionaries
│   │   └── supabase/               # Browser, Server, and Middleware Supabase clients
│   ├── types/
│   │   ├── chess.ts                # Board themes, piece themes, time controls, AI levels
│   │   └── database.ts             # TypeScript schema types
│   └── middleware.ts               # Auth session refresh & protected route guard
├── supabase/
│   └── migrations/
│       ├── 0001_initial_schema.sql # Tables, indexes, triggers, RPCs, RLS & Realtime
│       └── 0002_achievements_seed.sql
├── tests/
│   └── chess-rules.test.ts         # Automated tests for rules, AI, curriculum & i18n
├── .env.example                    # Environment variables template
├── capacitor.config.ts             # Android & iOS mobile packaging configuration
└── package.json
```

---

## Supabase Setup Instructions

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard and execute:
   1. [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql)
   2. [`supabase/migrations/0002_achievements_seed.sql`](supabase/migrations/0002_achievements_seed.sql)
3. In **Authentication -> URL Configuration**:
   - Set **Site URL** to `http://localhost:3000` (or your production domain).
   - Add `http://localhost:3000/auth/callback` and `https://your-domain.com/auth/callback` to **Redirect URLs**.
4. To grant your account **Admin** access to `/admin`:
   ```sql
   update public.profiles set role = 'admin' where username = 'your_username';
   ```
5. Copy `.env.example` to `.env.local` and fill in your **Project URL** and **Anon Key** from **Project Settings -> API**. Never expose `SUPABASE_SERVICE_ROLE_KEY` in client code.

---

## Run Locally

```bash
# 1. Install dependencies (also copies Stockfish assets to public/stockfish/)
npm install

# 2. Configure environment variables
cp .env.example .env.local

# 3. Run automated chess rules, AI, curriculum & i18n tests
npm test

# 4. Typecheck & build
npm run typecheck
npm run build

# 5. Start development server
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Deploy Online (Vercel + Supabase)

1. Push this repository to GitHub/GitLab.
2. Import the repository into [Vercel](https://vercel.com).
3. Add the environment variables from `.env.example` in Vercel Project Settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` (your production `https://...` URL)
4. Deploy. Update Supabase **Site URL** and **Redirect URLs** to match your production domain.

---

## Converting to Android & iOS (Capacitor)

The architecture cleanly isolates chess rules (`src/lib/chess`), AI (`src/lib/engine`), and Supabase (`src/lib/supabase`) and includes `capacitor.config.ts`:

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
npx cap add android
npx cap add ios
# Point Capacitor server.url to your deployed Next.js URL or static export
npx cap sync
```
