# SMA Arcade — MERN Browser Gaming Portal

A responsive, high-speed MERN-stack browser gaming portal where guests can immediately play built-in HTML5 action games and curated web embeds without logging in, while the administrator securely manages game embeds, categories, and multi-format sidebar advertisements.

## User Review & Critical Decisions

> [!IMPORTANT]
> **Confirmed Choices from Requirements Review**
> - **Visual Aesthetic**: Vibrant Retro-Modern Arcade (Dark & Electric) with deep obsidian surfaces, crisp high-contrast typography, and electric volt accents.
> - **Database & Stack**: MERN architecture powered by MongoDB Atlas (`MONGODB_URI`) with Express, React, and Node.js.
> - **Games Library**: Pre-loaded with four original built-in playable HTML5 Canvas games (Zombie Road Survival, Run-and-Gun Commando, Neon Drift Racer, Orbital Siege) alongside full admin support for embedding external HTML5 game URLs.
> - **Advertisement Aside**: Dedicated right-hand `<aside>` rail supporting Image Banners, Video Ads, and Custom HTML / AdSense snippets.

> [!NOTE]
> **Environment Secrets Required for Full MongoDB Atlas & Admin Lock**
> - Once built, add your `MONGODB_URI` connection string (and optionally `ADMIN_PASSCODE`) in Settings → Secrets.
> - To ensure the live preview works smoothly before `MONGODB_URI` is added, the Express backend will connect automatically to MongoDB Atlas whenever `MONGODB_URI` is provided and seamlessly fall back to a server-side persistent store with starter data when unconfigured. Similarly, if `ADMIN_PASSCODE` is not set in environment variables, the Admin Portal presents a one-time initial password setup form that hashes and locks your admin credentials on the server.

---

## 1. Overview & Core Concept

- **What It Does**: Delivers an instant-play online arcade portal where visitors jump straight into action, shooter, racing, and puzzle games with zero account friction, accompanied by a structured sponsorship/advertisement sidebar and an exclusive admin command center.
- **Target Audience / Persona**:
  - **Players (Guests)**: Casual and arcade gamers on desktop or mobile looking for fast-loading, full-featured browser games (like *Earn to Die* style upgrade survivors and *Metal Slug* style side-scrollers) without registration walls.
  - **Administrator (Syed Muneeb / SMA Technology)**: Site owner managing game embeds, category taxonomy, SEO metadata, and active sidebar advertisements.
- **Key Value**: Combines instant zero-login guest gameplay, deep AI and search engine discoverability (`robots.txt`, dynamic `sitemap.xml`, `llms.txt`, JSON-LD), and locked-down MERN content/ad management in one cohesive web application.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Guest Discovery & Instant Play**:
   - Visitors land on the hero showcase highlighting the flagship playable game with an immediate **Play Now** action, followed by a single-row category filter bar and live search.
   - Selecting any game transitions smoothly into the **Arcade Theater Stage** (`/play/:slug`) featuring a responsive 16:9 game viewport, keyboard/touch controls legend, Web Audio sound toggle, fullscreen mode, and quick-restart loop (`TITLE_MENU` → `PLAYING` → `PAUSED` → `GAME_OVER`).
   - Throughout browsing and gameplay, the right-hand `<aside>` Advertisement Rail showcases active sponsor banners, looping promo videos, or sandboxed HTML/AdSense units.
2. **Admin Authentication & Management**:
   - Navigating to the discreet footer link opens the **Admin Access Gate** (`/admin`).
   - First-time access either verifies the configured `ADMIN_PASSCODE` secret or guides the owner through claiming the one-time server-hashed admin password.
   - Once verified, the Admin Dashboard provides three focused tabs: **Games & Embeds** (add custom iframe URLs or edit built-in games), **Categories** (create, rename, reorder), and **Aside Advertisements** (manage image, video, or custom HTML/AdSense placements and priority order).

### Visual Identity & Theme

- **Aesthetic Direction**: Vibrant Retro-Modern Arcade (Dark & Electric) — disciplined 60-30-10 balance that feels tactile and energetic without neon visual clutter or generic cyberpunk tropes.
- **Color Palette & Mood**:
  - *Canvas (60%)*: Deep Obsidian (`#0B0E14`) for distraction-free game focus.
  - *Structural Surfaces (30%)*: Elevated Slate (`#131823` and `#1B2232`) with subtle hairline borders (`rgba(255,255,255,0.08)`) and crisp off-white body text (`#F1F5F9` / `#94A3B8`).
  - *Accents (10%)*: Electric Volt Lime (`#B8FF2C`) reserved strictly for primary play actions and active focus states, paired with Signal Amber (`#FFB020`) and Alert Crimson (`#EF4444`) for in-game HUD meters.
- **Typography & Hierarchy**:
  - *Display*: `Bricolage Grotesque` for punchy arcade headlines and game titles (`text-wrap: balance`).
  - *Body & Controls*: `Plus Jakarta Sans` for crisp legibility across navigation, descriptions, and admin tables.
  - *Scores & Telemetry*: `JetBrains Mono` with `tabular-nums` for live scores, play counts, and fuel/health gauges.
- **Component Styling & Layout**:
  - Clean 3-zone top bar (`SMA Arcade` brand wordmark — concise category links — single primary CTA).
  - Unboxed card metadata separated by subtle typographic dots (`Action · Built-in · 1,240 plays`) instead of pill badges.
  - Desktop 1440px asymmetric layout pairing the main catalog/game stage (`~75%`) with the dedicated `<aside>` ad rail (`~25%`), gracefully stacking on mobile devices.
  - Persistent footer displaying **"Developed by Syed Muneeb (SMA Technology)"** alongside sitemap and admin links.

### Interactive Feedback & Motion

- Snappy `150ms–200ms` compositor-only transitions (`transform`, `opacity`) on card hover lifts, modal reveals, and tab switches.
- Synthesized Web Audio API arcade sound effects for shots, collisions, upgrades, and UI clicks (with persistent mute toggle).
- Complete loading skeletons, empty-category prompts, and graceful fallback visuals if any external embed or media URL fails to load.

---

## 3. Key Product Decisions & Trade-Offs

- **Built-in Canvas Engines + Arbitrary Embeds**:
  - *Chosen Approach*: Bundle four genuine, responsive HTML5 Canvas action games alongside a flexible external iframe embedder.
  - *Why*: Guarantees instant, lag-free, high-fun gameplay on day one (matching *Earn to Die* and *Metal Slug* mechanics) while letting the admin scale the library indefinitely with third-party HTML5 game URLs.
  - *Alternatives Considered*: Pure external links only, which risks broken third-party hosts or empty initial catalogs.
- **Hybrid MongoDB Atlas Connection with Safe Local Fallback**:
  - *Chosen Approach*: Use Mongoose models targeting `MONGODB_URI`, paired with an automatic server-side fallback store if `MONGODB_URI` is not yet configured.
  - *Why*: Ensures true MERN MongoDB Atlas persistence once your connection string is supplied, while keeping the live preview immediately interactive during setup.
- **In-Memory Admin Session Tokens + Server-Side Hashing**:
  - *Chosen Approach*: Issue HMAC-signed Bearer tokens stored strictly in React memory (never `localStorage`), backed by `crypto.scrypt` password verification and route-level middleware.
  - *Why*: Protects admin endpoints from unauthorized access and prevents client-storage token theft while keeping guest gameplay completely unauthenticated.

---

## 4. Technical Architecture & Data Strategy

### Architecture & Component Diagram

```text
┌───────────────────────────────────────────────────────────────────────────┐
│                         Browser Client (React SPA)                        │
│  ┌──────────────────────┐  ┌──────────────────────┐  ┌─────────────────┐  │
│  │ Public Arcade Portal │  │  Game Theater Stage  │  │  Admin Console  │  │
│  │ • Hero & Search      │  │  • Built-in Canvas   │  │  • Auth Gate    │  │
│  │ • Category Filter    │  │    Game Engines (x4) │  │  • Game Embeds  │  │
│  │ • Game Grid          │  │  • Sandboxed Iframes │  │  • Categories   │  │
│  │ • Footer Attribution │  │  • Touch/Key HUD     │  │  • Ad Manager   │  │
│  └──────────┬───────────┘  └──────────┬───────────┘  └────────┬────────┘  │
│             │                         │                       │           │
│             └──────────────┬──────────┴───────────────────────┘           │
│                            ▼                                              │
│                 ┌─────────────────────┐                                   │
│                 │  Aside Ad Rail      │                                   │
│                 │  • Image / Video    │                                   │
│                 │  • Sandboxed HTML   │                                   │
│                 └──────────┬──────────┘                                   │
└────────────────────────────┼──────────────────────────────────────────────┘
                             │ REST JSON + Bearer Admin Auth
                             ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                    Express + Node.js API Server                           │
│  ┌────────────────────┐  ┌─────────────────────┐  ┌────────────────────┐  │
│  │ Public & SEO       │  │ Auth & Validation   │  │ Admin CRUD Routes  │  │
│  │ • GET games/cats   │  │ • Scrypt Hash Check │  │ • Games & Embeds   │  │
│  │ • GET active ads   │  │ • Rate Limiter      │  │ • Categories       │  │
│  │ • /robots.txt      │  │ • URL / NoSQL Guard │  │ • Aside Ads        │  │
│  │ • /sitemap.xml     │  └─────────────────────┘  └─────────┬──────────┘  │
│  │ • /llms.txt        │                                     │             │
│  └─────────┬──────────┘                                     │             │
│            └───────────────────────┬────────────────────────┘             │
│                                    ▼                                      │
│                  ┌───────────────────────────────────┐                    │
│                  │ Mongoose ODM (MongoDB Atlas)      │                    │
│                  │ + Local Persistent Fallback Store │                    │
│                  └───────────────────────────────────┘                    │
└───────────────────────────────────────────────────────────────────────────┘
```

### Data Model & State

- **Game**: `title`, `slug`, `categoryId`, `description`, `sourceType` (`builtin` or `embed`), `builtinKey` / `embedUrl`, `thumbnailUrl`, `controlsHint`, `featured`, `isActive`, `playCount`, `seoKeywords`, timestamps.
- **Category**: `name`, `slug`, `description`, `sortOrder`.
- **Advertisement**: `title`, `format` (`image` | `video` | `html`), `mediaUrl`, `htmlSnippet`, `targetUrl`, `placementNote`, `priority`, `isActive`, `impressions`, `clicks`.
- **AdminConfig**: Stores the server-side `scrypt` admin credential hash when claimed via first-run setup (overridden automatically whenever `ADMIN_PASSCODE` is defined in environment secrets).

### Interactive Component & State Mapping

- **Catalog Filtering & Search**: Category tabs and search inputs query/filter the active games list in real time and update URL parameters for shareable deep links.
- **Game Player Stage**: Clicking any game card mounts either the corresponding HTML5 Canvas game engine (managing animation frames, keyboard/touch listeners, upgrade currency, and clean teardown on exit) or a sandboxed `<iframe>` for admin-embedded external games, incrementing play counts via non-blocking API calls.
- **Aside Advertisement Controller**: Fetches active ads ordered by priority, rotates multiple active slots smoothly or lets users cycle sponsor spotlights, tracks impressions/clicks, and isolates custom HTML/AdSense scripts inside a sandboxed iframe.
- **Admin CRUD Forms**: Validate URLs (`http:` / `https:` only), sanitize fields before submission, display inline validation errors, and immediately refresh both the admin table and public catalog state on save.

### Security & SEO Safeguards

- **Admin Isolation & Credential Hygiene**: Database secrets (`MONGODB_URI`) and `ADMIN_PASSCODE` remain strictly on the Node.js server via `process.env`; all admin mutations require a verified HMAC-signed Bearer token with rate-limited login and strict `http:`/`https:` URL validation (blocking `javascript:` or `data:` payloads and NoSQL operator injection).
- **Iframe & Ad Sandboxing**: External embedded games and custom HTML/AdSense ads run inside restricted `<iframe>` sandboxes so third-party scripts cannot read parent window state or admin session memory.
- **Search & AI Discoverability**: Express dynamically generates `/robots.txt` (permitting major search and AI crawlers like Googlebot, GPTBot, ClaudeBot, and PerplexityBot), `/sitemap.xml` (dynamically reflecting every active game and category), `/llms.txt` (concise machine-readable game catalog summary), and per-route OpenGraph + Schema.org `VideoGame` JSON-LD metadata.
