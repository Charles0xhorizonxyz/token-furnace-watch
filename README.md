# Token Furnace Watch by 0xhorizon

A leaderboard of crypto tokens with ongoing buyback-and-burn programmes, measured on-chain.
Tokens are ranked by **net burn** (tokens burned minus new tokens minted) per year, as a share of circulating supply.

The whole site is one static file, `index.html`. It needs no server. Each visitor pastes their own
free Alchemy API key, which stays in their browser and is sent only to Alchemy, never to 0xhorizon.
The page suggests, optionally, restricting the key to the site's domain in Alchemy's dashboard.

## Publish it on GitHub Pages (free)

1. Sign in at github.com as `Charles0xhorizonxyz`.
2. Click **New repository**, name it `token-furnace-watch` (or any name), set it to **Public**, and create it.
3. On the new repo page, click **uploading an existing file**, then drag in `index.html` and `README.md`. Click **Commit changes**.
4. Go to **Settings → Pages**. Under "Build and deployment", set **Source** to *Deploy from a branch*,
   **Branch** to `main` and folder `/ (root)`, then **Save**.
5. After a minute or two the site is live at `https://charles0xhorizonxyz.github.io/token-furnace-watch/`.

To use your own domain (for example `furnace.0xhorizon.xyz`), enter it under **Settings → Pages → Custom domain**
and add the CNAME record GitHub shows you at your domain registrar.

## Where the token list comes from

Candidates come from DefiLlama's Holders Revenue data (protocols whose holder-revenue methodology says
the revenue buys and burns their token), plus well-known exchange and app tokens. Each EVM token is only
added after checking on-chain that burns to the dead or zero address recur. HYPE is read from Hyperliquid's
public API and DefiLlama instead, because it lives on Hyperliquid's own chain.

## Development

- `CLAUDE.md` — project brief for coding agents (architecture, data sources, decisions, roadmap).
- `tests/sim.test.js` — run `node tests/sim.test.js` (Node 18+) after any change; it mocks all network calls.

## Updating the token list

The curated list is the `TOKENS` array near the top of the `<script>` in `index.html`. Each entry needs:
`chain` (`eth`, `bsc`, `base`, `arb` or `polygon`), the token contract `addr` in lowercase, `sym`, `name` and a one-line `note`.
Only add tokens whose burns are recurring on-chain transfers to the dead (`0x…dEaD`) or zero address.

## How the numbers are measured

- **Burned**: transfers into the dead or zero address (via the visitor's Alchemy key).
- **Minted**: transfers out of the zero address.
- **Net burn / yr**: the last 90 days of (burned − minted), annualised, divided by circulating supply
  (total supply minus the dead-address balance, read from public RPCs).
- **Trend**: the daily net-burn pace of the last 30 days compared with the 90 days before it.
- **HYPE**: HYPE held by the Assistance Fund counts as burned; daily figures use DefiLlama's Hyperliquid
  holders revenue divided by the day's HYPE price, and the fund's exact trades for the last ~2 weeks.
  These figures are labelled "partly estimated from revenue" on the page.
- **Status**: *Regular* means at least 3 burns in the last year and the latest burn is not overdue
  (less than twice the usual gap ago).
- Prices come from DexScreener and are only used for dollar figures.
- Data is kept as daily totals for the last 365 days in the visitor's browser; refreshes only fetch new blocks.

Visitors' Alchemy apps should enable Ethereum, BNB Smart Chain, Base, Arbitrum, Polygon PoS and Solana.
The page lists these networks and has a "Check my key" button that tests each one and says which are missing.
HYPE, PUMP, BONK and CAKE load without a key.

## Revenue-based tokens (Solana)

PUMP, BONK and CAKE are marked "rev" on the board: their burns are **estimates**, not counted transfers: DefiLlama's daily holders revenue
(dollars spent buying the token) times the share that is burned, divided by that day's price (DefiLlama prices).
Circulating supply comes from CoinGecko. If the visitor's key has Solana enabled, total supply is also read on-chain.
To add another revenue-based token, give it `src:'llama'`, the DefiLlama `slug`, the CoinGecko id (`gecko`),
and `share` (the fraction of holders revenue that is burned).

CAKE is revenue-based because on-chain it mints ~60M a week and burns ~60M back; those near-cancelling transfers
would swamp its real fee-funded burn (about 0.4M a week). Any on-chain token whose mints and burns nearly cancel
is flagged with ⚠ on the board.

## Table features

Every column header sorts the table (click again to reverse). The search box filters by token, project, chain,
status, or "rev" / "on-chain". The # column always shows the rank by net burn per year.
