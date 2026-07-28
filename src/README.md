# Lumi `src` architecture

## Composition
- `App.tsx` — application composition root.
- `layouts/` — desktop shell/layout.
- `views/` — top-level Home and Playlist screens.
- `components/player/composePlayerSurfaces.tsx` — composes MiniPlayer, Now Playing, and Queue surfaces.

## Domains
- `hooks/usePlayback.ts` — audio engine state/listeners and playback actions.
- `hooks/useQueue.ts` — queue ordering and shuffle behavior.
- `hooks/usePlaylists.ts` — playlist persistence, search/sort, local/Drive sources.

## Platform integration
- `hooks/useMediaSession.ts` — Chromium/Windows media controls.
- `hooks/useTaskbarControls.ts` — Electron thumbnail-toolbar IPC.
- `hooks/useKeyboardShortcuts.ts` — desktop keyboard commands.
- `hooks/useSessionPersistence.ts` — last-session persistence.

## Presentation helpers
- `hooks/usePlayerUI.ts` — player overlay state.
- `hooks/useCurrentArtwork.ts` — current-song artwork resolution.
- `hooks/useDefaultArtwork.ts` — default artwork pool.
- `config/theme.ts` — shared brand tokens.

## Utilities/services/types
- `services/` — external/audio-source integrations.
- `utils/` — pure helpers.
- `types/` — canonical audio and playlist domain contracts, exposed through `types/index.ts`.
- `store.ts` — persisted application data.

### Maintenance rule
Prefer adding behavior to the owning domain hook/component rather than growing
`App.tsx`. `App.tsx` should remain wiring and top-level application flow.

## Drive configuration note
`driveConfig.ts` is consumed by the renderer-side Drive service. A browser/Electron
renderer API key is not a secret once shipped, so production safety depends on
restricting that Google API key in Google Cloud to the required APIs and allowed
application/origin constraints. Do not place service-account credentials or other
private secrets in `src`.
