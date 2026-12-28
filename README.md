# Nami — anime discovery, tracking & streaming

Nami is an open-source anime web app with AniList metadata, airing discovery, personal tracking and a provider-backed streaming player. The repository now includes the **Aniraku Go backend** under `backend/`; you do not need to locate or download a separate backend repository.

## Included

- AniList-powered search, trending, seasonal, airing and title pages.
- Watch history, resume position, continue-watching, bookmarks, title/episode notes, ratings and comments.
- Player with Sub/Dub discovery, provider/server selection, HLS and MP4 playback, HLS quality/audio/subtitle tracks, seeking, and automatic source fallback.
- Aniraku backend: Go API, provider manager, server discovery, stream resolver, guarded media proxy, HLS rewriting, episode metadata fallback and health endpoint.
- Optional Supabase user-data sync and backend account/sync endpoints.
- Spatial UI: translucent glass planes floating over an environment lit by the current title's artwork, a floating ornament nav (bottom dock on phones), depth/tilt on cards, and fallbacks for reduced motion and reduced transparency.
- Responsive desktop and mobile UI.

## Friend-circle quick start

1. Run `sh start.sh` (needs Docker), then open <http://localhost:8080>. Friends on the same network use `http://YOUR-IP:8080`; nothing to configure.
2. For friends elsewhere, use a private network such as Tailscale rather than exposing the port to the internet.
3. Optional accounts and sync: create a Supabase project, run both files in `supabase/migrations/` in order, fill in `config.js`, and turn off new sign-ups once everyone has joined.

## Quick start — local development

Requirements:
- Docker with Docker Compose (recommended for the Go backend).
- Node.js 20+ and Python 3 for the static frontend.

1. Create the backend environment file:

   ```bash
   cp .env.backend.example .env.backend
   ```

2. Start the streaming backend:

   ```bash
   docker compose up --build -d
   ```

3. Check backend health:

   ```bash
   curl http://localhost:43211/api/v1/health
   ```

4. In a second terminal, start Nami:

   ```bash
   npm run dev
   ```

5. Open <http://localhost:4173>. Go to **Profile → Streaming backend** and set:

   ```text
   http://localhost:43211
   ```

The local CORS origins are already included in `.env.backend.example`. If you change the frontend port, add that exact origin to `ANIRAKU_CORS_ORIGINS` and restart the backend.

## Deploy the backend

A root-level `render.yaml` is included for the Render Blueprint flow.

1. Push this repository to your GitHub account.
2. In Render, create a **Blueprint** from that repository and select the included `render.yaml`.
3. Set `ANIRAKU_CORS_ORIGINS` to the exact public Nami origin, e.g. `https://your-site.pages.dev` (comma-separated if you have multiple origins).
4. Optional: configure `TMDB_READ_ACCESS_TOKEN` for additional episode metadata fallback.
5. Optional: configure Supabase URL and anon key if you want the backend's account/sync endpoints. These are not required for public server discovery/playback.
6. Wait for `/api/v1/health` to report healthy. Copy the deployed backend origin (e.g. `https://nami-streaming-api.onrender.com`).
7. Open Nami → Profile → Streaming backend, paste that origin and save.

For Cloudflare Pages, deploy the Nami project root as a static site and configure SPA fallback to `/index.html`. Keep the backend as a separate service; Cloudflare Pages cannot run the Go API process itself.

## Streaming API wiring

Nami calls:
- `GET /api/v1/servers?animeId=<AniList ID>&episode=<number>&lang=sub|dub`
- `POST /api/v1/stream` as a final resolver fallback.
- The backend returns media URLs through its own `/api/v1/proxy` gateway so provider-specific headers and HLS rewriting remain server-side.

The frontend is already wired to this response contract. See [docs/STREAMING.md](docs/STREAMING.md) and the backend's [provider guide](backend/docs/PROVIDERS.md).

## Configuration notes

- `.env.backend.example` is a safe template; copy it to `.env.backend`. Never commit the populated file.
- Supabase and OAuth settings are optional for the streaming endpoints. Configure them only if you want those account features.
- The backend's source collectors depend on upstream providers and network egress. A provider may be unavailable, change its site, or return no episode for a particular title. The player tries other returned providers and then the resolver fallback.
- Live provider availability has not been guaranteed by a local build check. Verify with a real episode after deployment.
- Use only media you are authorized to access and distribute. Private hosting does not itself grant media rights. Nami does not bundle episode video files.

## Metadata and user data

Anime metadata is fetched from AniList. Guest progress and personal data stay in the browser. Optional Supabase integration uses the included RLS migration in `supabase/migrations/0001_nami_user_data.sql`.

## Project layout

```text
src/                    Nami frontend
public/                 Static assets
backend/                Aniraku Go streaming API and provider modules
docs/                   Nami integration documentation
supabase/               Optional user-data schema and RLS
.env.backend.example    Local backend environment template
docker-compose.yml      Local backend runner
render.yaml             Render backend Blueprint
```

## License and upstream notices

Nami's frontend and included backend retain their respective license and attribution files. Review `backend/LICENSE`, `backend/README.md`, and upstream provider terms before deployment. The Aniraku backend is included as a separate component; its license and obligations remain applicable.

