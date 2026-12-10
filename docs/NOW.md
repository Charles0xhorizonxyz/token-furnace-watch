# Now: current state of Token Furnace Watch

Rewrite this file at the end of every session.

Last updated: 2026-12-11 by the Token Furnace Watch session.

## Done

- LIVE since 2026-12-09: public repo https://github.com/Charles0xhorizonxyz/token-furnace-watch, GitHub Pages at
  https://charles0xhorizonxyz.github.io/token-furnace-watch/ from `main`, root. Only `main` is pushed, one squashed
  commit per publish. Pre-rewrite commits stay local under refs/original/: never pushed, never deleted.
- Second publish, 2026-12-10: Settings page, ETH and BNB, Level / Trend notes, favourites with a share link,
  daily readings with ratings, phone readings through public ntfy channels.
- Third publish, 2026-12-11, on the founder's go typed in this session. What it adds:
  - **Phone readings as the site's own notifications** (Web Push), replacing the ntfy channels, which anyone could
    post to. "Turn on" in Settings; every day or only unusual days; favourites and rating-tuned bars per device;
    three or more favourites arrive as one notification. Signed with the site's VAPID key, held only in GitHub secrets.
  - **Push helper**: Cloudflare Worker `furnace-watch-push` at https://furnace-watch-push.0xhorizon-tools.workers.dev
    (code in `worker/`), storing only anonymous push subscriptions. Setup steps in `worker/README.md`.
  - Add to Home Screen: `manifest.webmanifest`, `sw.js`, `icons/` (needed for notifications on iPhone).
  - Board: Status next to the token; a progress bar and grey placeholders while data loads; "Not loaded" on failure.
  - HYPE's fund purchases table shows the latest 25.
  - Settings → "Your other devices": one link or QR code carrying favourites and ratings, never the key.
- Tests: tests/sim.test.js 97 checks, tests/push.test.js 10 (encryption matches RFC 8291 Appendix A),
  tests/serve.test.js 6. Key-pattern scan of the published tree: clean.

## Not checked

- A notification arriving on a real device: needs a device to turn readings on after this publish, then a manual
  run of the workflow (Actions → Daily readings → Run workflow).
- iPhone (home-screen app) notifications: not tried on a device yet.

## Waiting on the founder

- Turning readings on from a phone, for the first real-device test.
- Whether CLAUDE.md should point to docs/HANDSHAKE.md and docs/NOW.md, and be updated for ETH, BNB and readings.

## Next

1. First real-device notification test.
2. Plan for roadmap item 2, "check any token" by chain and contract, before any code.
3. Phone readings for the tokens that need a key (would need a key stored in GitHub secrets: the founder's decision).

## Moved to "To delete"

- Nothing yet.
