# Token Furnace by 0xhorizon — project brief for coding agents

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
  The helper also has a Cloudflare timer (07:15 UTC) that starts the "Daily readings" workflow through GitHub's API
  (secret GH_DISPATCH_TOKEN: fine-grained, this repo, Actions read/write only; decided by the owner 2026-12-15, because
  GitHub's schedule ran 15-20 h late). The workflow's own schedule is a backup that skips if a run succeeded in 24 h.
- `tools/social.js` — the daily post for Telegram and X (same morning job, after the phone readings); `tests/social.test.js`.
  Secrets as in README "Daily posts"; never print them. X posts carry no link (X charges more for links).
  X is OAuth 2.0 (@tokenfurnaceorg): each run trades X_REFRESH_TOKEN and saves the new one via GH_SECRETS_TOKEN
  (fine-grained, this repo, Secrets read/write only; decided by the owner 2026-12-15) before posting. Runs never overlap.
  The first token comes from bot-secrets.ps1's Authorize flow, never the console's Generate button (no tweet.write).
- Highlights (`renderHl()`, Past days `renderPast()`; an old `#daily` link opens the board with Past days open) read `data/daily.json`, written by social.js (DAILY_OUT) and
  committed to main by the daily workflow every morning (decided by the owner 2026-12-17). So main moves on its own:
  **before a publish, bring data/ from origin/main into dev** (`git checkout origin/main -- data/` on dev, commit), or the
  squash would roll the file back.
- `tools/dexsport-pools.mjs` + `.github/workflows/dexsport-pools.yml` — weekly `data/dexsport-pools.json` for the
  Dexsport deposit pools card on DESU's page (`dexCard()`/`dexDraw()` in index.html). Public archive nodes + DefiLlama,
  no keys. Pools and tokens are listed in the script; see README "Dexsport deposit pools".
- Deposits card on HYPE, ASTER, GRVT, AVNT, GNS, OVER pages (`DEP`, `depCard()`/`depDraw()`): DefiLlama
  `api.llama.fi/protocol/{slug}`, daily, by token and chain, staking left out; HLP shown beside Hyperliquid's bridge,
  never added (its USDC is on the same chain). DefiLlama's "address" for Veranta is not the vault: the vault is the
  tranche 0x9447…E7f9 + vault manager 0xe9fB…48DD (from tx-builder.veranta.xyz/addresses). See README "Deposits held".

## Architecture (all inside the `<script>` at the end of index.html)

`TOKENS` array = the curated list (19 tokens); `SECTORS` above it gives each one its Sector column label (a new token needs one: a test checks). Each token has one of these data adapters (plus ETH and BNB, below):

1. **On-chain EVM** (default): `alchemy_getAssetTransfers` with the visitor's key.
   - Burned = ERC-20 transfers **to** `0x…dEaD` or `0x0`. Minted = transfers **from** `0x0`. Also `DEAD_MORE`
     (SHIB's `0xdead…42069420694206942069`), only for a token with a balance there: `readToken()` reads it (public RPC)
     and `sync()` then pulls transfers to it; once tracked it stays tracked.
   - First load pages newest-first back 365 days (`WINDOW`), max `PAGE_CAP`=40 pages of 1,000 per query;
     later refreshes fetch ascending from `last block + 1`. If the cap is hit, `cover` records how far back data goes.
   - Stored as **daily totals** `days["YYYY-MM-DD"] = [burned, minted, burnTransferCount]` plus the latest 60
     burn transactions (`txs`). Raw transfers are never stored: VVV alone now makes ~9,000 burn transfers a day.
   - Supply/price without a key: `eth_call` on public RPCs (publicnode) for decimals, totalSupply, dead balance;
     price from DexScreener `tokens/v1/{chain}/{addr}`.
2. **HYPE** (`chain:'hl'`): no key. HYPE held by the Assistance Fund `0xfefe…fefe` counts as burned
   (formally recognised by a validator vote, Dec 2025). Daily history = DefiLlama `summary/fees/hyperliquid?dataType=dailyHoldersRevenue`
   ÷ daily average price (Hyperliquid `candleSnapshot` coin `@107`); the last ~2 weeks are replaced by the fund's
   exact trades (`userFillsByTime`). Supply from `tokenDetails` (circulatingSupply). Checked: DefiLlama-derived
   amounts matched exact fills within ~7% over 13 days. The page's "Also burned outside the fund" line (`outsideHtml()`,
   2026-12-23) is context only: maxSupply − totalSupply, plus HyperEVM's zero address (`rpc.hyperliquid.xyz/evm`). An earlier approach (fund USD value ÷ price) was too noisy — don't revive it.
3. **Revenue-based** (`src:'llama'`, shown with a "rev" tag): no key. Daily burned = DefiLlama daily holders revenue
   × `share` ÷ price from `coins.llama.fi/chart/{chain}:{addr}`. Circulating supply from CoinGecko
   `coins/markets` (one batched call, cached 60s). With Solana enabled in the key, `getTokenSupply` reads total supply on-chain.
   Used for PUMP and CAKE.
4. **ETH** (`src:'supply'`): no key. Daily net supply change from ultrasound.money (burned vs issued).
5. **BNB** (`src:'deadbal'`, `win:365`): growth of the dead-address balance, read through the visitor's key
   (archive `eth_getBalance` in batches); averaged over 365 days because the Auto-Burn is quarterly.

**Daily readings** (`reading()`): one day's net burn against the token's previous 90 days, fixed bars
(above usual ≥ 75th percentile, below ≤ 25th, unusual ≥ 97th / ≤ 3rd); occasional burners get "burn day" / "overdue".
Rating buttons were tried and removed (2026-12-11). **Phone readings**: Web Push; `tools/daily.js` (GitHub Actions,
07:15 UTC) sends each subscribed device its favourites' readings, keyless tokens only. Setup: `worker/README.md`.

## Metric definitions (keep README + page methodology in sync if you change these)

- **Net burn / yr** = (burned − minted over the last 90 days, or less if coverage is shorter) × 365/90 ÷ circulating supply.
- **Coverage**: `cover` holds one start per query (burns to 0x0, burns to dead, mints). All sums in `analyse()` start at the
  latest of them, so burns and mints always cover the same days; labels then read "N-day pace" / "last N days".
  VVV hits `PAGE_CAP` (~9,000 burn transfers a day in Dec 2026), so it shows a short window until refreshes fill it.
- **Circulating supply**: EVM = totalSupply − dead balances (0x…dEaD plus any `DEAD_MORE` address); HYPE = Hyperliquid circulatingSupply; rev tokens = CoinGecko.
- **Trend** = daily net pace of the last 30 days vs the 90 days before (needs ≥118 days of data). Noisy for lumpy burners.
- **Status**: Regular = ≥3 burns in the last year and the last one < 2× the usual gap ago (min 3 days); else Overdue / Occasional / Inactive.
- **Dust** (`dustRule()`, 2026-12-29; limits raised from $10 / 1% at the owner's request): a day with under $100 burned, or under 5% of the median real burn that year, is a speck sent to
  the dead address: no burn day, and not counted in the usual burn, rhythm, last burn or number of burns. ASTER gets more specks than
  real burns. Don't measure dust against the largest burns: UNI's one-off 100M would turn its regular burns into dust. No price = only the 5% rule.
- **⚠ fragile** = minted and burned both large and |net| < 20% of the smaller → figure depends on timing.
- Sorting: token-amount columns sort by **USD value** (amounts aren't comparable across tokens); blanks sort last;
  `#` always shows the rank by net burn / yr regardless of sort.

## Curated list and why (verified on-chain / via DefiLlama, December 2026)

On-chain: UNI (eth, Firepit fee-switch burns), VVV (base), GNS (arb, also mints → watch ⚠), AVNT (base),
FLIP (eth, also mints), ASTER (bsc), RSR (eth), DESU (bsc, Dexsport, every ~7 weeks), BGB (eth, quarterly),
USUAL (eth, ~daily), TREE (eth, many senders — some may be user burns), GEOD (polygon), GRVT (eth, new: 2 burns in Nov 2026),
OVER (eth, Overtime, added 2026-12-15: a team wallet burns to 0x…dEaD monthly, ~16%/yr of circulating).
HYPE (hl). Revenue-based: PUMP (sol, share 1), CAKE (bsc, share 1).
Native coins: ETH (supply), BNB (dead-address balance).

Decisions worth knowing:
- **CAKE is revenue-based on purpose**: on-chain it mints ~60M/week and burns ~60M back; the real burn is ~0.4M/week.
  On-chain net swung past 100%/yr depending on which weekly transfer fell inside the window.
- **OVER is read on Ethereum only**: on OP Mainnet, Base and Arbitrum its burns and mints come from a CCIP
  BurnMintTokenPool (bridge traffic). Its burner is an EOA, so the chain can't prove the tokens came from buybacks;
  a year's burns (8.7M) exceed what DefiLlama's buyback revenue (~$70K/30d) buys at Dec 2026 prices.
- **BONK removed 2026-12-23** (owner's call): BONK.fun's buy-and-burn went to 0% on 2025-12-03 (revenue.letsbonk.fun timeline; 51% now
  buys BONK for Bonk, Inc.'s treasury). DefiLlama's holders revenue kept the old 58% split until 2026-12-18, so we overstated
  burns ~700x (Q1 2026: 343B vs ~0.47B reported by Blockworks). For any `src:'llama'` token, re-read the adapter's methodology now and then.
- **Deposit moves in the daily post**: ±1% in a day counts (`DEP_MIN`, owner's call 2026-12-23; was ±10%).
- **Not yet**: LINEA (dual burn; on Linea the history is mostly bridge mints/burns from 450 senders; one EOA
  0x5731…f314 burns every few days since Oct 2025 but isn't confirmed as the official burner: needs a per-sender filter).
  AVAX fee burn is outweighed by staking issuance: listed under "Also burning".
- **Excluded**: ORE (bought-back ORE is "buried" and re-mintable, plus constant mining emissions), Aethir ATH on Arbitrum
  (900M "burned" from 116 senders = bridge withdrawals), SSV / TORN / O (inactive), OKB (burns ended 2025),
  KCS / GT (burn on their own chains), LEO (rarely on Ethereum), SHIB (community donations, not revenue).
- Other native-coin burns (e.g. TRX) are listed on the page under "Also burning, not on the board yet".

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
- "Check any token" chains (`CHECK_CHAINS`, 17) were tested with a real key on 2026-12-15. Alchemy's transfer history
  is missing on Mantle, opBNB and Sonic ("EAPIs not enabled"); Blast isn't offered; Abstract is deprecated (2026-12-15).
  Linea, ZKsync, Scroll, Unichain, World Chain, Ink, Soneium and Berachain return no `blockTimestamp`: `pubBlockTimes()`
  dates them from the public node (don't confuse it with `blockTimes()`, the BNB one). Adding a chain: `CHAINS`,
  `CHECK_CHAINS`, `CG_TO_CHAIN`, `CG_PLATFORM`, `ALCHEMY_NAMES`.
- A pasted address is found on its chain by `findChains()` (getCode + decimals on every chain's public node, no key).
- Testing in a browser: going from one `#check=` link to another doesn't reload the page; add a `?r=` to get new code.

## Status

- Tested: logic with mocked data (`tests/sim.test.js`), each data source live individually.
- Live since 2026-12-09; renamed Token Furnace and moved to https://tokenfurnace.org on 2026-12-15 (the old github.io
  address redirects; `CNAME` file in the repo; keep it in every publish). Publish = one squashed
  commit on `main`, founder's typed go; work on `dev`). Checked with a real key in a real browser: all 19 tokens load,
  no console errors, 360px layout OK. Phone notification confirmed on the founder's phone 2026-12-11; an iPhone (home-screen app) not yet.
- **Version** (decided by the owner 2026-12-18): the footer shows `Version a.b.c.d` (`#ver` in index.html), started at 0.0.10.1.
  Add 1 to the last number for each round of changes made on dev, and again on each publish (bump it on dev before squashing).
- Current state and next steps: `docs/NOW.md`.

## Roadmap (owner's priorities, in order)

1. ~~Publish on GitHub Pages~~ (done). Optional: custom domain e.g. `furnace.0xhorizon.xyz`; a card on 0xhorizon.xyz.
2. ~~v2: "Check any token"~~ (built 2026-12-11: `#check=<chain>:<address>`, EVM only, never ranked; since 2026-12-15 it lives
   in the leaderboard's filter box `#q`, `ckHint()`: a whole address is looked up at once, names on Enter; see README).
3. More coverage: Solana on-chain burns, more DefiLlama candidates (ETH and BNB done).
4. Nice to have: aligned windows for lumpy burners (DESU, BGB), CSV export (per-token URLs `#cake` done).
