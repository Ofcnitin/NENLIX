<div align="center">

# 🌊 Nenlix

### Anime discovery, tracking & streaming — in one beautiful web app

[![Live Site](https://img.shields.io/badge/▶_Live_Site-nenlix.pages.dev-2ea44f?style=for-the-badge)](https://nenlix.pages.dev)
[![Backend](https://img.shields.io/badge/API-nami--streaming--api.onrender.com-blue?style=for-the-badge)](https://nami-streaming-api.onrender.com/api/v1/health)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

**[🌐 Open Nenlix](https://nenlix.pages.dev)** · [Report a Bug](https://github.com/Ofcnitin/NENLIX/issues) · [Request a Feature](https://github.com/Ofcnitin/NENLIX/issues)

</div>

---

## 📸 Screenshots

| Home | Browse |
|:---:|:---:|
| ![Nenlix home page](https://nenlix.pages.dev/public/screenshots/home.jpg) | ![Nenlix browse page](https://nenlix.pages.dev/public/screenshots/browse.jpg) |

## ✨ About

**Nenlix** is an open-source anime web app with AniList-powered metadata, airing discovery, personal tracking, and a provider-backed streaming player. The repository includes the **Aniraku Go backend** under `backend/` — no separate backend repository needed.

The live deployment runs entirely on free tiers:

| Piece | Service | URL |
|---|---|---|
| Frontend | Cloudflare Pages | https://nenlix.pages.dev |
| Streaming API | Render (Free) | https://nami-streaming-api.onrender.com |
| Metadata | AniList GraphQL API | https://anilist.co |
| Accounts & sync (optional) | Supabase | — |

> ⏳ The free backend sleeps when idle, so the first streaming request after a break can take about a minute to wake up.

## 🚀 Features

- 🔍 **Discovery** — AniList-powered search, trending, popular, seasonal and recently-aired rows, plus rich title pages
- 📺 **Streaming player** — Sub/Dub discovery, provider & server selection, HLS and MP4 playback, quality/audio/subtitle tracks, seeking, and automatic source fallback
- 🔖 **Personal tracking** — watch history, resume position, continue-watching, bookmarks, title/episode notes, ratings and comments
- 👤 **Guest-first** — everything works without an account; progress stays in your browser
- ☁️ **Optional cloud sync** — Supabase-backed accounts with row-level security for syncing your library across devices
- 🎨 **Spatial UI** — translucent glass planes over artwork-lit environments, floating ornament nav (bottom dock on phones), depth/tilt cards, reduced-motion and reduced-transparency fallbacks
- 📱 **Fully responsive** — desktop and mobile layouts
- ⚙️ **Aniraku backend** — Go API with provider manager, server discovery, stream resolver, guarded media proxy, HLS rewriting, episode-metadata fallback and a health endpoint

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Vanilla JavaScript (ES modules), HTML, CSS — no framework, no build dependencies |
| Backend | Go (Aniraku), Docker |
| Metadata | AniList GraphQL |
| Database / Auth (optional) | Supabase (Postgres + RLS) |
| Hosting | Cloudflare Pages (frontend) · Render (backend) |
| Tests | Node.js built-in test runner |

## 🏃 Quick Start (local)

**Requirements:** Docker with Docker Compose (backend), Node.js 20+ (frontend).

```bash
# 1. Clone
git clone https://github.com/Ofcnitin/NENLIX.git
cd NENLIX

# 2. Backend environment
cp .env.backend.example .env.backend

# 3. Start the streaming backend
docker compose up --build -d
curl http://localhost:43211/api/v1/health

# 4. Start the frontend (second terminal)
npm run dev
```

Open <http://localhost:4173>, then go to **Profile → Streaming backend** and set `http://localhost:43211`.

**Friend-circle mode:** run `sh start.sh` (needs Docker) and open <http://localhost:8080>. Friends on the same network use `http://YOUR-IP:8080` — nothing to configure. For friends elsewhere, use a private network such as Tailscale rather than exposing the port to the internet.

## ☁️ Deployment

This repo deploys as two pieces:

### Backend — Render

A root-level `render.yaml` is included.

1. Push this repository to your GitHub account.
2. In Render, create a **Web Service** (Docker, free instance) from the repo — root directory `backend/`, Dockerfile `./Dockerfile`, health check `/api/v1/health`. (The Blueprint flow may ask for payment details; the manual free Web Service does not.)
3. Set environment variables:
   - `PORT=43211`
   - `ANIRAKU_SERVER_HOST=0.0.0.0`
   - `ANIRAKU_SERVER_DEBUG=false`
   - `ANIRAKU_CORS_ORIGINS=https://your-site.pages.dev` (exact frontend origin; comma-separated for multiple)
   - Optional: `TMDB_READ_ACCESS_TOKEN`, Supabase keys for account/sync endpoints
4. Wait for `/api/v1/health` to report `{"status":"ok"}`.

### Frontend — Cloudflare Pages

1. Create a Pages project from this repo (or direct-upload the build output).
2. Build command: `npm run build` · Output directory: `dist`
3. Set `streamingApiBase` in `config.js` to your backend origin, e.g. `https://nami-streaming-api.onrender.com`.
4. Make sure the backend's `ANIRAKU_CORS_ORIGINS` contains your exact Pages origin.

## 🔌 Streaming API

Nenlix calls:

- `GET /api/v1/servers?animeId=<AniList ID>&episode=<number>&lang=sub|dub` — server discovery
- `POST /api/v1/stream` — final resolver fallback
- `GET /api/v1/health` — health check

Media URLs are returned through the backend's own `/api/v1/proxy` gateway so provider-specific headers and HLS rewriting stay server-side. See [docs/STREAMING.md](docs/STREAMING.md) and the backend's [provider guide](backend/docs/PROVIDERS.md).

## ⚙️ Configuration Notes

- `.env.backend.example` is a safe template — copy it to `.env.backend` and **never commit** the populated file.
- Supabase and OAuth settings are optional; streaming works without them. To enable accounts: create a Supabase project, run both files in `supabase/migrations/` in order, fill in `config.js`, and turn off new sign-ups once everyone has joined.
- The backend's source collectors depend on upstream providers and network egress. A provider may be unavailable, change its site, or return no episode for a title — the player tries other providers, then the resolver fallback.
- Use only media you are authorized to access and distribute. Hosting does not itself grant media rights, and Nenlix does not bundle episode video files.

## 📁 Project Layout

```text
src/                    Nenlix frontend (app.js, subtitles.js, styles.css)
public/                 Static assets
backend/                Aniraku Go streaming API and provider modules
docs/                   Integration documentation
supabase/               Optional user-data schema and RLS migrations
scripts/                Build check + static bundle writer
tests/                  Node test suite
config.js               Frontend runtime config (backend URL, Supabase)
.env.backend.example    Local backend environment template
docker-compose.yml      Local backend runner
render.yaml             Render backend definition
```

## 🧪 Development

```bash
npm run build   # build check + writes static site to dist/
npm test        # run the test suite
npm run dev     # serve locally on :4173
```

## 🤝 Contributing

Issues and pull requests are welcome. Please keep changes focused, run `npm run build && npm test` before submitting, and never commit secrets or populated `.env` files. See [CONTRIBUTING.md](CONTRIBUTING.md).

## 📄 License

Nenlix is released under the **[MIT License](LICENSE)** — free to use, copy, modify and distribute, with attribution.

The included Aniraku backend (`backend/`) is also MIT-licensed; see [backend/LICENSE](backend/LICENSE) and [backend/README.md](backend/README.md) for its notices. Anime metadata is provided by [AniList](https://anilist.co); all artwork and titles belong to their respective owners.

---

<div align="center">

Made with 🌊 · **[Open Nenlix →](https://nenlix.pages.dev)**

</div>
