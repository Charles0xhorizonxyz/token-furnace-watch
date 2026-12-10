# Token Furnace Watch by 0xhorizon — project brief for coding agents

A public leaderboard of crypto tokens with **ongoing, revenue-funded buyback-and-burn programmes**,
ranked by **net burn per year as a % of circulating supply**. Owner: 0xhorizon (GitHub `Charles0xhorizonxyz`).

## Hard constraints (decided with the owner — don't change without asking)

- **Static site.** It must deploy to GitHub Pages as-is. Splitting into modules or adding a
  build step is fine only if the output is still plain static files. One exception, decided by the owner on
  2026-12-11: the small push helper in `worker/` (Cloudflare Worker + KV) that stores phone-reading subscriptions.
  It holds no API keys and no personal data; the board must keep working without it. Nothing else server-side.
- **Bring-your-own key.** Each visitor pastes their own free Alchemy API key; it is stored only in their
  browser (`localStorage`, key `furnacewatch.v1`; data saved under the old name `burnboard.v1` is still read). Never commit, hard-code or proxy any API key.
- **Curated list first.** v1 is a curated leaderboard. "Check any token by contract" is the planned v2.
- **Honest numbers over flattering ones.** Rank by *net* burn (burned − minted), flag fragile figures,
  and keep tokens off the board rather than show a misleading number.

## Files

- `index.html` — the whole app (HTML, CSS, JS in one file; Chart.js 4.4.1 from cdnjs).
- `README.md` — user-facing: what it is, how to publish on GitHub Pages, methodology.
- `tests/sim.test.js` — Node test with mocked network; run `node tests/sim.test.js` (Node 18+). Must pass before committing.
- `tests/push.test.js`, `tests/serve.test.js` — push encryption/helper, and the preview server. Must pass too.
- `sw.js`, `manifest.webmanifest`, `icons/` — notifications and Add to Home Screen.
- `worker/` — push helper and its setup guide; `tools/daily.js` sends the readings, `tools/webpush.js` encrypts and signs.

## Architecture (all inside the `<script>` at the end of index.html)

`TOKENS` array = the curated list. Each token has one of three data adapters:

1. **On-chain EVM** (default): `alchemy_getAssetTransfers` with the visitor's key.
   - Burned = ERC-20 transfers **to** `0x…dEaD` or `0x0`. Minted = transfers **from** `0x0`.
   - First load pages newest-first back 365 days (`WINDOW`), max `PAGE_CAP`=40 pages of 1,000 per query;
     later refreshes fetch ascending from `last block + 1`. If the cap is hit, `cover` records how far back data goes.
   - Stored as **daily totals** `days["YYYY-MM-DD"] = [burned, minted, burnTransferCount]` plus the latest 60
     burn transactions (`txs`). Raw transfers are never stored: VVV alone had ~102,000 burn/mint transfers a year.
   - Supply/price without a key: `eth_call` on public RPCs (publicnode) for decimals, totalSupply, dead balance;
     price from DexScreener `tokens/v1/{chain}/{addr}`.
2. **HYPE** (`chain:'hl'`): no key. HYPE held by the Assistance Fund `0xfefe…fefe` counts as burned
   (formally recognised by a validator vote, Dec 2025). Daily history = DefiLlama `summary/fees/hyperliquid?dataType=dailyHoldersRevenue`
   ÷ daily average price (Hyperliquid `candleSnapshot` coin `@107`); the last ~2 weeks are replaced by the fund's
   exact trades (`userFillsByTime`). Supply from `tokenDetails` (circulatingSupply). Checked: DefiLlama-derived
   amounts matched exact fills within ~7% over 13 days. An earlier approach (fund USD value ÷ price) was too noisy — don't revive it.
3. **Revenue-based** (`src:'llama'`, shown with a "rev" tag): no key. Daily burned = DefiLlama daily holders revenue
   × `share` ÷ price from `coins.llama.fi/chart/{chain}:{addr}`. Circulating supply from CoinGecko
   `coins/markets` (one batched call, cached 60s). With Solana enabled in the key, `getTokenSupply` reads total supply on-chain.
   Used for PUMP, BONK and CAKE.

## Metric definitions (keep README + page methodology in sync if you change these)

- **Net burn / yr** = (burned − minted over the last 90 days, or less if coverage is shorter) × 365/90 ÷ circulating supply.
- **Circulating supply**: EVM = totalSupply − dead balance; HYPE = Hyperliquid circulatingSupply; rev tokens = CoinGecko.
- **Trend** = daily net pace of the last 30 days vs the 90 days before (needs ≥118 days of data). Noisy for lumpy burners.
- **Status**: Regular = ≥3 burns in the last year and the last one < 2× the usual gap ago (min 3 days); else Overdue / Occasional / Inactive.
- **⚠ fragile** = minted and burned both large and |net| < 20% of the smaller → figure depends on timing.
- Sorting: token-amount columns sort by **USD value** (amounts aren't comparable across tokens); blanks sort last;
  `#` always shows the rank by net burn / yr regardless of sort.

## Curated list and why (verified on-chain / via DefiLlama, December 2026)

On-chain: UNI (eth, Firepit fee-switch burns), VVV (base), GNS (arb, also mints → watch ⚠), AVNT (base),
FLIP (eth, also mints), ASTER (bsc), RSR (eth), DESU (bsc, Dexsport, every ~7 weeks), BGB (eth, quarterly),
USUAL (eth, ~daily), TREE (eth, many senders — some may be user burns), GEOD (polygon), GRVT (eth, new: 2 burns in Nov 2026).
HYPE (hl). Revenue-based: PUMP (sol, share 1), BONK (sol, BONK.fun, share 50/58), CAKE (bsc, share 1).

Decisions worth knowing:
- **CAKE is revenue-based on purpose**: on-chain it mints ~60M/week and burns ~60M back; the real burn is ~0.4M/week.
  On-chain net swung past 100%/yr depending on which weekly transfer fell inside the window.
- **Excluded**: ORE (bought-back ORE is "buried" and re-mintable, plus constant mining emissions), Aethir ATH on Arbitrum
  (900M "burned" from 116 senders = bridge withdrawals), SSV / TORN / O (inactive), OKB (burns ended 2025),
  KCS / GT (burn on their own chains), LEO (rarely on Ethereum), SHIB (community donations, not revenue).
- Native-coin burns (ETH base fee, BNB Auto-Burn, TRX) are listed on the page under "Also burning, not on the board yet".

To find new candidates: `https://api.llama.fi/overview/fees?dataType=dailyHoldersRevenue` → filter protocols whose
`methodology.HoldersRevenue` mentions "burn" and total30d ≥ $20K; map to token addresses via `https://api.llama.fi/protocols`
(`address`, `gecko_id`); then **verify on-chain** that burns to dead/zero recur before adding.

## Gotchas learned the hard way

- Alchemy's `docs-demo` key only works from the alchemy.com origin and rate-limits quickly; real tests need a real key.
- Alchemy errors sometimes come back without a `message` field; `alchemy()` retries 429/5xx/"rate limit" up to 3 times.
- A disabled network on the visitor's key returns 401/403 or a CORS failure → message tells them which network to enable.
  The key panel lists networks (`NETS`) and "Check my key" probes each (`eth_blockNumber`, Solana `getSlot`).
- claude.ai artifact pages block outbound fetches — the site can't be previewed as a Claude artifact; open it from
  disk (file://) or any static server.
- DefiLlama daily data lags ~1 day, so revenue-based tokens show "last burn 1–2 days ago".
- BscScan is behind Cloudflare bot checks — don't scrape it; use RPC/Alchemy.

## Status

- Tested: logic with mocked data (`tests/sim.test.js`), each data source live individually.
- **Not yet tested end-to-end with a real key in a real browser.** First job: open `index.html`, paste a key, confirm
  all 17 tokens load, CAKE shows single-digit %, no console errors, layout OK at 360px width.

## Roadmap (owner's priorities, in order)

1. Publish on GitHub Pages (repo `token-furnace-watch`), optional custom domain e.g. `furnace.0xhorizon.xyz`.
2. v2: "Check any token" input (chain + contract → same EVM adapter, not ranked unless curated).
3. More coverage: Solana on-chain burns, native-coin burns (ETH/BNB), more DefiLlama candidates.
4. Nice to have: aligned windows for lumpy burners (DESU, BGB), shareable per-token URLs (`#cake`), CSV export.
