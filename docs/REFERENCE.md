# Reference archive notes

The supplied `Aniraku-main.zip` was reviewed before implementation. Its README and architecture guide established the useful product shape: AniList-backed discovery, a title-centered watch flow, watch history, bookmarks, recommendations, player controls, and responsive layouts. The archive also contains a React/Vite codebase and separate-backend assumptions for playback and account synchronization.

Nami is a separate, lightweight implementation inspired by those product requirements rather than a blind copy of the reference repository. It uses AniList's documented public GraphQL API for metadata and schedule data, stores guest state locally, includes an optional Supabase/RLS data model, and exposes an operator-managed source adapter. Existing third-party resolver/provider behavior from the reference is intentionally not carried over: only media the operator owns or is licensed to distribute should be registered.
