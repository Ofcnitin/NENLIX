# Nami streaming integration

Nami ships with the Aniraku Go backend in `backend/`. The frontend is wired to the backend's actual playback API contract.

## Endpoints

### Server discovery

`GET /api/v1/servers?animeId=<AniList numeric ID>&episode=<episode>&lang=sub|dub`

The backend returns an array of server objects:

```json
[
  {
    "name": "Provider server label",
    "provider": "provider-family",
    "lang": "sub",
    "sources": [
      {
        "url": "https://backend.example/api/v1/proxy?url=...",
        "type": "hls",
        "quality": "1080p",
        "subtitles": [
          { "url": "https://backend.example/api/v1/proxy?url=...", "lang": "en", "label": "English" }
        ],
        "verification": "proxy"
      }
    ]
  }
]
```

The API's actual Go response types are in `backend/internal/core/models.go`. The backend wraps upstream media and subtitle URLs through its proxy gateway before returning them. It also handles provider headers and HLS rewriting in the proxy layer.

### Final resolver fallback

`POST /api/v1/stream`

```json
{ "animeId": 12345, "episode": 1, "lang": "sub", "quality": "auto" }
```

Nami calls this after discovered candidates fail. The backend resolves its fallback provider chain and returns a `StreamResult` with `sources`, optional `headers`, `qualities`, `intro`, `outro` and `downloads`.

## Player

- Sub and Dub server pools are fetched in parallel.
- Direct HLS/MP4 sources are preferred before embed sources.
- Fatal hls.js errors and HTML media errors advance to the next source.
- The resolver endpoint is attempted once after the discovered pool is exhausted.
- HLS quality levels, audio tracks and subtitle tracks are exposed when present in the manifest.
- Provider-supplied subtitle tracks are downloaded by the player and converted to clean WebVTT (`src/subtitles.js`) before being attached to the video element. This handles SRT and ASS/SSA files, and turns literal `\N`, `\n`, `\h` and `<br>` sequences into real line breaks. ASS override tags such as `{\an8}` are removed (italic/bold are kept). If a subtitle cannot be fetched or converted, the raw track URL is attached as a fallback.
- For `Sub` audio the English subtitle track is selected automatically when one exists; choose another from the Subtitles menu or switch it off.
- Subtitles embedded in HLS manifests are rendered by hls.js; their cues are cleaned of the same escape sequences as they appear.
- Leaving the watch page stops playback, destroys the hls.js instance and releases subtitle blobs.

> Backend note: the `/api/v1/proxy` gateway forwards subtitle bytes unchanged and only relabels generic binary types as `text/vtt`. Converting SRT/ASS to WebVTT server-side would let other clients benefit too, but the frontend does not depend on it.
- Browser controls provide seeking, volume and fullscreen.
- Episode playback position is restored and saved to Nami's progress history.
- Selecting a server reorders candidates so that server is tried first.

## Run locally

```bash
cp .env.backend.example .env.backend
docker compose up --build -d
npm run dev
```

Open `http://localhost:4173`, then set the backend URL in **Profile → Streaming backend** to `http://localhost:43211`.

Health check: `http://localhost:43211/api/v1/health`.

## Deploy

The root `render.yaml` deploys `backend/` as a separate Docker service. Configure `ANIRAKU_CORS_ORIGINS` to the exact Nami site origin(s), then paste the deployed backend origin into **Profile → Streaming backend**.

The backend requires Go 1.27.4; the included Dockerfile pins the matching builder image. The frontend can be deployed as a static site, e.g. Cloudflare Pages.

## Operational and rights notes

Provider discovery depends on upstream sites, provider terms, network egress and title/episode availability. No build can guarantee that a third-party provider will return a playable source at runtime. Test a real episode after deployment and monitor backend health/logs.

The backend does not include video files. Ensure that you have the rights and permissions required for any media you access or distribute. A private project or private deployment does not create those rights. Keep backend secrets out of the frontend and repository.
