<div align="center">

# 🌊 Nenlix

### Anime discovery, tracking & streaming — in one beautiful web app

[![Live Site](https://img.shields.io/badge/▶_Live_Site-nenlix.pages.dev-2ea44f?style=for-the-badge)](https://nenlix.pages.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

**[🌐 Open Nenlix](https://nenlix.pages.dev)** · [Report a Bug](https://github.com/Ofcnitin/NENLIX/issues) · [Request a Feature](https://github.com/Ofcnitin/NENLIX/issues)

</div>

---

## 📸 Screenshots

| Home | Browse |
|:---:|:---:|
| ![Nenlix home page](https://nenlix.pages.dev/public/screenshots/home.jpg) | ![Nenlix browse page](https://nenlix.pages.dev/public/screenshots/browse.jpg) |

## ✨ About

**Nenlix** is an anime web app with rich metadata, airing discovery, personal tracking, and a smooth streaming player — designed to feel fast, calm and cinematic on both desktop and mobile.

## 🚀 Features

- 🔍 **Discovery** — search, trending, popular, seasonal and recently-aired rows, plus rich title pages
- 📺 **Streaming player** — Sub/Dub, multiple servers, quality and subtitle tracks, seeking, and automatic source fallback
- 🔖 **Personal tracking** — watch history, resume position, continue-watching, bookmarks, notes, ratings and comments
- 👤 **Guest-first** — everything works without an account; progress stays in your browser
- ☁️ **Optional cloud sync** — account-based sync for your library across devices
- 🎨 **Spatial UI** — translucent glass planes over artwork-lit environments, floating navigation, depth/tilt cards, and accessibility fallbacks
- 📱 **Fully responsive** — desktop and mobile layouts

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | JavaScript (ES modules), HTML, CSS |
| Backend | Go |
| Metadata | AniList |
| Database / Auth (optional) | Supabase |

## ☁️ Deployment

Nenlix is deployed as a static frontend with a separate backend service, wired together through runtime configuration. The live site is available at **[nenlix.pages.dev](https://nenlix.pages.dev)**.

## ⚙️ Configuration Notes

- Runtime configuration is kept separate from application code and is environment-specific.
- Optional account and sync features remain disabled until configured.
- Secrets and credentials are never stored in this repository.
- Streaming availability depends on upstream providers; playback is intended only for media you are authorized to access.

## 🤝 Contributing

Issues and feature requests are welcome through the repository's issue tracker.

## 📄 License

Nenlix is released under the **[MIT License](LICENSE)**.

Anime metadata is provided by [AniList](https://anilist.co); all artwork and titles belong to their respective owners.

---

<div align="center">

Made with 🌊 · **[Open Nenlix →](https://nenlix.pages.dev)**

</div>
