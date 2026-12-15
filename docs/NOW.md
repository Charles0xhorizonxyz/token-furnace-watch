# Now: current state of Token Furnace Watch

Rewrite this file at the end of every session.

Last updated: 2026-12-15 by the Dexsport pools session.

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
- Fourth publish, 2026-12-11, on the founder's go: rating buttons removed (readings use fixed bars, above usual from
  the 75th percentile, below usual from the 25th); the QR code moved into the favourites card; a monthly keep-alive
  job so GitHub does not pause the daily schedule; CLAUDE.md brought up to date; plan for "check any token"
  in docs/PLAN-check-any-token.md.
- Fifth publish, 2026-12-11, on the founder's go: **Check any token** (chain + ERC-20 contract, read through the
  visitor's key like the curated on-chain tokens; never ranked; warnings from its own data; up to 10 kept; link
  `#check=<chain>:<address>`).
- First real notification received on the founder's phone, 2026-12-11 (manual run of the workflow).
- Card on 0xhorizon.xyz linking here, live 2026-12-11 (done from the 0xHorizon session).
- Tests: tests/sim.test.js, tests/push.test.js (encryption matches RFC 8291 Appendix A), tests/serve.test.js, all
  passing. Key-pattern scan of the published tree: clean.
- Sixth publish, 2026-12-15, on the founder's go: **Dexsport deposit pools** card on DESU's page (pull request #1,
  squash-merged as 1fe0461, branch deleted). What Dexsport holds in its deposit pools on 13 EVM chains, weekly since
  launch, by token and by chain, today's balances read live. `data/dexsport-pools.json` is refreshed by the
  "Dexsport pools data" workflow (Mondays 03:17 UTC, commits to `main`; weekly update about 2 minutes, full rebuild
  about an hour). Fixed before merging: live reads try the key only on the five networks the key panel lists (others
  logged CORS errors), and batches of 3 for drpc's free plan (Optimism always failed). Checked in a real browser,
  locally and on the live site: card, chart and buttons work, all 13 chains read live, no console errors, 360px fine.

## Not checked

- The first scheduled Monday run of "Dexsport pools data" (2026-12-21, 03:17 UTC): check that it added the new week
  and committed to `main`.
- The first scheduled (not manual) run, 07:15 UTC on 2026-12-12.
- iPhone (home-screen app) notifications: not tried on a device yet.

## Waiting on the founder

- Whether to store an Alchemy key in GitHub secrets so phone readings can include UNI, BNB and the other key tokens.



## Next

1. After 2026-12-21: check the first scheduled Dexsport pools run.
2. iPhone test (home-screen app).
3. Check a few real tokens with "Check any token" on the live site, with the founder's key.
4. Phone readings for the tokens that need a key (would need a key stored in GitHub secrets: the founder's decision).

## Moved to "To delete"

- Nothing yet.
