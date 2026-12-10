# Now: current state of Token Furnace Watch

Rewrite this file at the end of every session.

Last updated: 2026-12-10 by the Token Furnace Watch session.

## Done

- LIVE since 2026-12-09: public repo https://github.com/Charles0xhorizonxyz/token-furnace-watch, GitHub Pages at
  https://charles0xhorizonxyz.github.io/token-furnace-watch/ from `main`, root. Only `main` is pushed, one squashed
  commit per publish. Pre-rewrite commits stay local under refs/original/: never pushed, never deleted.
- Second publish, 2026-12-10, on the founder's go typed in this session. What it added:
  - Short UI: key setup in three steps on a **Settings** page (#settings; old #profile links still work),
    details behind "?" pop-ups, aligned charts, project logos, warm ember palette.
  - **ETH** (net supply change from ultrasound.money, no key) and **BNB** (growth of the dead-address balance via
    the visitor's key, averaged over 365 days because the Auto-Burn is quarterly; labelled on the board).
  - A Level / Trend note on every token page, and a "Data source" line.
  - CoinGecko: one shared call per page load; the last good reply is kept a day and labelled "from saved data, N h old".
  - Error messages never show the Alchemy key (tested).
  - **Favourites**: ☆ on the board and token pages, pinned to the top of the board and of the ranking beside a token
    page, saved in the browser, shareable with a link (#watch=uni,bnb). "Clear my data" in Settings.
  - **Daily readings** for favourites (one day against the token's previous 90 days) with 👍 😐 👎 ratings that tune
    the above / below bars, and "since your last visit".
  - **Phone readings** through ntfy: `.github/workflows/daily-readings.yml` runs `tools/daily.js` every day at
    07:15 UTC for HYPE, PUMP, BONK, CAKE and ETH, posting to public channels `tokenfurnacewatch-<symbol>`. No secrets.
    One test message was sent to `tokenfurnacewatch-hype` on 2026-12-10 on the founder's go.
- Tests: tests/sim.test.js 89 checks, tests/serve.test.js 4. Key-pattern scan of the published tree: clean.
- Checked in a real browser with the founder's key, 1280px and 360px: all 19 tokens load, no page console errors.

## Not checked

- The scheduled workflow on GitHub's runners: it first runs at the next 07:15 UTC after the push (or by hand from the
  Actions tab). CoinGecko may rate-limit runners; readings do not depend on it.

## Waiting on the founder

- Review of everything in this publish; feedback expected 2026-12-11.
- Whether CLAUDE.md should point to docs/HANDSHAKE.md and docs/NOW.md, and be updated for ETH, BNB and readings.

## Next

1. Founder's feedback on this publish.
2. Plan for roadmap item 2, "check any token" by chain and contract, before any code.
3. Phone readings for the tokens that need a key (would need a key stored in GitHub secrets: the founder's decision).

## Moved to "To delete"

- Nothing yet.
