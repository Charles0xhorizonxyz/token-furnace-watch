# Token Furnace by 0xhorizon

A leaderboard of crypto tokens with ongoing buyback-and-burn programmes, measured on-chain.

The site is static: `index.html` plus a service worker, a manifest and icons for adding it to a phone's home screen.
The only server-side piece is a small optional helper for daily phone readings (see "Phone readings" below); the
board and token pages work without it. Each visitor pastes their own
free Alchemy API key, which stays in their browser and is sent only to Alchemy, never to 0xhorizon.
The page suggests, optionally, restricting the key to the site's domain in Alchemy's dashboard.

## Publish it on GitHub Pages (free)

1. Sign in at github.com as `Charles0xhorizonxyz`.
2. Click **New repository**, name it `token-furnace-watch` (or any name), set it to **Public**, and create it.
3. On the new repo page, click **uploading an existing file**, then drag in `index.html` and `README.md`. Click **Commit changes**.
4. Go to **Settings → Pages**. Under "Build and deployment", set **Source** to *Deploy from a branch*,
   **Branch** to `main` and folder `/ (root)`, then **Save**.
5. After a minute or two the site is live at `https://charles0xhorizonxyz.github.io/token-furnace-watch/`.

**Live at https://tokenfurnace.org** (registered at Njalla). The `CNAME` file in the repo holds the domain; DNS has
GitHub Pages' four A and four AAAA records on the root, `www` as a CNAME to `charles0xhorizonxyz.github.io`, and the
TXT record that verifies the domain for the GitHub account. The old address,
`https://charles0xhorizonxyz.github.io/token-furnace-watch/`, redirects there. Saved data (key, favourites, checked
tokens) belongs to the address it was saved under, so visitors from the old address start fresh once.

## Where the token list comes from

Candidates come from DefiLlama's Holders Revenue data (protocols whose holder-revenue methodology says
the revenue buys and burns their token), plus well-known exchange and app tokens. Each EVM token is only
added after checking on-chain that burns to the dead or zero address recur. HYPE is read from Hyperliquid's
public API and DefiLlama instead, because it lives on Hyperliquid's own chain.

## Development

- `CLAUDE.md` — project brief for coding agents (architecture, data sources, decisions, roadmap).
- `tests/sim.test.js` — run `node tests/sim.test.js` (Node 18+) after any change; it mocks all network calls.
- `tests/serve.test.js` — checks the local preview server, the manifest and icons, and the local push helper.
- `tests/push.test.js` — checks push encryption (against RFC 8291's worked example), VAPID signing and the helper.
- Phone readings end to end on this computer: `node tools/serve.js 8081 --push`, then see `worker/README.md`.
- Local preview: `node tools/serve.js` (or double-click `preview.cmd` on Windows), then open http://localhost:8080/.
  Work happens on the `dev` branch; `main` is what GitHub Pages serves.

## Updating the token list

The curated list is the `TOKENS` array near the top of the `<script>` in `index.html`. Each entry needs:
`chain` (`eth`, `bsc`, `base`, `arb` or `polygon`), the token contract `addr` in lowercase, `sym`, `name` and a one-line `note`.
Only add tokens whose burns are recurring on-chain transfers to the dead (`0x…dEaD`) or zero address.

## How the numbers are measured

- **Burned**: transfers into the dead or zero address (via the visitor's Alchemy key). A token that also holds a balance
  at SHIB's burn address `0xdead000000000000000042069420694206942069` has transfers there counted too (the list of such
  extra burn addresses is `DEAD_MORE` in index.html; checked at every load, so it costs a key query only where it applies).
- **Minted**: transfers out of the zero address.
- **Net burn / yr**: the last 90 days of (burned − minted), annualised, divided by circulating supply
  (total supply minus the balances of the dead address and of any extra burn address, read from public RPCs). BNB uses the last 365 days (see below).
- **Trend**: the daily net-burn pace of the last 30 days compared with the 90 days before it.
- **Very active tokens**: the first load reads at most 40,000 transfers for each of burns to the zero address, burns to
  the dead address and mints. When one of them reaches that limit, every figure uses only the days all three cover, and
  says so ("10-day pace", "last 10 days"); the history grows with each refresh.
- **HYPE**: HYPE held by the Assistance Fund counts as burned; daily figures use DefiLlama's Hyperliquid
  holders revenue divided by the day's HYPE price, and the fund's exact trades for the last ~2 weeks.
  These figures are labelled "partly estimated from revenue" on the page.
  Its page also shows HYPE **burned outside the fund**, for context, never counted in the ranking: HyperCore's 1B maximum
  minus its total supply, and the balance of HyperEVM's zero address (burned priority fees). HyperEVM base fees are burned too,
  but no balance shows them.
- **Status**: *Regular* means at least 3 burns in the last year and the latest burn is not overdue
  (less than twice the usual gap ago).
- **Dust**: days with under $100 burned, or under 5% of the token's usual burn, don't count as burns: they are specks someone sent to the dead address.
- Prices come from DexScreener and are only used for dollar figures. CoinGecko (supply and price for ETH, BNB and the
  revenue-based tokens) is called once per page load; its last good reply is kept in the browser for a day, so a
  CoinGecko rate limit doesn't blank those tokens. A figure taken from that saved reply is labelled
  "from saved data, N h old" on the board and the token page.
- Each token page names its data source ("Data source: …").
- Error messages never show the Alchemy key: any text that could echo Alchemy's request address is cleaned before it is shown.
- Data is kept as daily totals for the last 365 days in the visitor's browser; refreshes only fetch new blocks.

Visitors' Alchemy apps should enable Ethereum, BNB Smart Chain, Base, Arbitrum, Polygon PoS and Solana.
The key is set on the page's **Settings** (top right, or `#settings`; old `#profile` links still work). First-time visitors without a key are invited
to set it up there, in three steps: get a key, paste it, check the networks. The networks are checked automatically when the page opens; the "Check" button runs it again.
HYPE, PUMP, CAKE and ETH load without a key.

## Revenue-based tokens

PUMP and CAKE are marked "rev" on the board: their burns are **estimates**, not counted transfers: DefiLlama's daily holders revenue
(dollars spent buying the token) times the share that is burned, divided by that day's price (DefiLlama prices).
Circulating supply comes from CoinGecko. If the visitor's key has Solana enabled, total supply is also read on-chain.
To add another revenue-based token, give it `src:'llama'`, the DefiLlama `slug`, the CoinGecko id (`gecko`),
and `share` (the fraction of holders revenue that is burned).

BONK was on the board until 2026-12-23. BONK.fun's buy-and-burn went from 35% of fees to 0% in December 2025 (see the timeline on
revenue.letsbonk.fun; 51% now buys BONK for the treasury of Bonk, Inc.), but DefiLlama only corrected its split on 2026-12-18,
so the board had been counting burns that no longer happened. It is listed under "Also burning, not on the board yet".

CAKE is revenue-based because on-chain it mints ~60M a week and burns ~60M back; those near-cancelling transfers
would swamp its real fee-funded burn (about 0.4M a week). Any on-chain token whose mints and burns nearly cancel
is flagged with ⚠ on the board.

## ETH (native coin)

ETH burns base fees and blob fees inside the protocol rather than by transfer, and issues new ETH to stakers.
Its **net burn** is the change in total supply, from ultrasound.money's public supply series (about one point a day,
no key needed; fetched at most every 6 hours). When issuance is larger than the burn, supply grows and the figure is negative.
The burned / issued split uses one issuance rate, set so the last 30 days' burn matches ultrasound.money's exact
30-day burn total; issuance for each day follows the time between supply points. The net figure does not depend on that split.

## BNB (native coin)

BNB burns in two ways, and both land in the dead address `0x…dEaD` on BNB Chain: the quarterly Auto-Burn
(about 1.6M BNB each time) and the BEP-95 share of every transaction fee. Its **net burn** is the growth of that
address's BNB balance, read through the visitor's Alchemy key (BNB Chain must be enabled): the balance at each day's
first block (UTC), found by interpolating block times between anchor blocks about a week apart. No new BNB is
issued, so nothing is subtracted. Circulating supply and price come from CoinGecko. The first load reads about
430 values in batches of 10; later visits read only the new days.

Because one Auto-Burn would fall inside a 90-day window on some days and not on others, swinging the figure
between about 0.05% and 5% a year, BNB's net burn / yr is annualised over the **last 365 days**, and no trend is shown.
The token setting is `win:365`; it can be reused for other lumpy burners. The board says so in a line above the
ranking, and BNB's figure is labelled "365-day average" on the board and its page. The Settings page warns that BNB's
history uses more of the visitor's Alchemy allowance on first load.

## Daily readings

Each favourite gets a **reading** of its latest full day on the board ("Your favourites, latest day") and on its page:

- **Steady burners** (a burn on most days, or continuous): the day's net burn as a percentile of the same token's
  previous 90 days. *Above usual* from the 75th percentile, *below usual* from the 25th; *unusually high / low* at the
  top or bottom 3%, which also counts as notable.
- **Occasional burners**: a *burn day* is compared with the token's other burns in the past year; otherwise the reading
  says *no burn* or *overdue* (more than twice the usual gap, minimum 3 days).
- Revenue-based tokens and HYPE read their latest day with data (DefiLlama lags about a day).
- The bars are fixed: above usual from the 75th percentile, below usual from the 25th. (Rating buttons that tuned
  them were tried and removed on 2026-12-11; ratings saved earlier are dropped.)
- "Since your last visit" lists notable days of favourites between the last visit and the latest reading (up to a week).

### Phone readings (the site's own notifications)

In Settings, **Turn on** asks the browser for permission and subscribes it to the site's notifications (Web Push).
Each morning the device gets the reading for each favourite that loads without a key (HYPE, ETH, PUMP, CAKE);
three or more favourites arrive as one notification. The visitor chooses **Every day** or **Only unusual days**
(notable readings). Tapping a notification opens the token page (or the board for a digest).
Favourites that need an Alchemy key are named in the card and not included yet.

How it works:
- `sw.js` (service worker) shows the notifications and opens only pages of this site.
- `worker/worker.mjs`, a small Cloudflare Worker, keeps the list of subscribed devices: an anonymous push address,
  its keys, favourites and mode. No names, emails, IPs or API keys. **Turn off** deletes the entry.
- `tools/daily.js` runs the page's own script in Node without a browser or key, reads a fixed day for every keyless
  token (HYPE and ETH: yesterday; PUMP, CAKE: the day before, because of DefiLlama's lag), then sends each device
  its notifications, encrypted for that browser (RFC 8291) and signed with the site's VAPID key (RFC 8292), which only
  the GitHub job holds, so nobody else can send in the site's name. Devices the push service reports as gone are removed.
  Readings built from revenue estimates end with "Figures (partly) estimated from revenue."
- `.github/workflows/daily-readings.yml` runs it every day at 07:15 UTC (and on demand): tests first, then the send.
  Secrets: `VAPID_PRIVATE`, `PUSH_ADMIN_TOKEN`; variable `PUSH_API`. Until the helper is set up the card says
  "Coming soon" and the job only computes readings. Setup steps: `worker/README.md`.
  Try it without sending: `node tools/daily.js --dry`.
- iPhone and iPad need the site added to the home screen first (Share → Add to Home Screen); the card says so.

GitHub pauses scheduled workflows in public repositories after 60 days without commits; re-enable it in the Actions tab.

### Daily posts (Telegram group and X)

After the phone readings, the same morning job runs `tools/social.js`: one post with the notable burn days of the day
(unusually high or low, burn day, overdue), deposit moves on the six deposits cards (±1% in a day, largest in dollars
first; a new 90-day high or low or all-time high is mentioned when the move is at least 3%), and, when a key is available, the top three by net burn
per year. Telegram gets the full post with a link per token; X gets a version under 280 characters without links (X
charges more for a post with a link; the profile carries the address). A quiet day still posts and says so.

- Settings in GitHub: secrets `TELEGRAM_BOT_TOKEN`, `X_CLIENT_ID`, `X_CLIENT_SECRET`, `X_REFRESH_TOKEN`, `GH_SECRETS_TOKEN`,
  optional `ALCHEMY_KEY` (a separate free key for the bot, never a visitor's), and the variables `TELEGRAM_CHAT`
  (the community group, e.g. `@tokenfurnace`) and `TELEGRAM_THREAD` (the "Daily burns" topic's id; without it, General). A channel without its settings is skipped.
- Storing them without pasting into the chat: `tools/telegram-secrets.ps1` (bot token, group, topic) and
  `tools/bot-secrets.ps1` (the X keys, the bot's Alchemy key). Each key is read from the clipboard, never shown.
- X uses OAuth 2.0 (apps made since December 2026 can't use OAuth 1.0a). Its access token lasts about two hours, so each
  run trades the refresh token for a new pair; X then retires the old refresh token, and the job saves the new one as the
  secret `X_REFRESH_TOKEN` before posting. That uses `GH_SECRETS_TOKEN`: a fine-grained GitHub token for this repository
  only, with "Secrets: read and write" and nothing else. Runs never overlap (`concurrency`), so two can't trade the same
  token. To get the first refresh token, `bot-secrets.ps1` choice 1 opens X's "Authorize app" page for @tokenfurnaceorg
  (OAuth 2.0 with PKCE; scopes tweet.read, tweet.write, users.read, offline.access) and stores what X returns. Not the
  console's "Access Token → Generate": that token has DM scopes but no tweet.write, so X refuses the post (403). If the
  chain ever breaks, the X post fails with that instruction and Telegram still posts.
- Every link in the Telegram post goes straight to the token's page on the site.
- The same job writes `data/daily.json` and commits it to `main`: the site's **highlights** above the board: the **Yesterday** card
  holds the whole daily post (total burned, burns, deposits, leaders), with **Past days** (the last 30) opening under
  the cards; beside it each token's latest burn and the day's deposit moves. Visitors need no key to see them; with the bot's `ALCHEMY_KEY` they cover all
  tokens, without it only the keyless ones. Favourites come first there with a ★, and a small dot marks a token that
  burned since your last visit (only for tokens that burn now and then: a daily burner would always have one).
- The Telegram bot (@tokenfurnace_bot) shows as **Jules the Stoker**; its portrait is `brand/jules-the-stoker.png` (SVG source beside it).
- A link to the site pasted on X, Telegram or elsewhere shows `brand/share-card.png` (1200×630, the furnace logo; the `og:` / `twitter:` tags in index.html). Its source is `brand/share-card.html`: edit it, then render it at 1200×630 with headless Chrome. X and Telegram keep an old preview for a while; X refreshes when the link is posted again after a few days.
- A run sends only once a day: a later run skips if an earlier one already posted (the backup schedule looks back 24 hours, a
  timer-started or manual run looks back to 00:00 UTC). Test posts are never skipped.
- Actions → Daily readings → Run workflow with **Dry run**: the same with the bot's key, on GitHub; prints the post, the
  highlights summary and how long it took; sends and saves nothing.
- `node tools/social.js --dry` prints both posts with today's data and sends nothing. `tests/social.test.js` checks the
  X token refresh (mocked: the new refresh token is saved before posting), the 280-character limit and the escaping.

## Pages

- **Board** (`#`): the leaderboard, the "also burning" list and the methodology.
- **Token pages** (`#hype`, `#cake`, … the symbol in lower case): one page per token, shareable by its link.
  Under the figures, a short **Level / Trend** note explains them from the token's own daily data: how much was
  burned and minted, whether one big burn or many small ones make up the figure, and what moved the trend.
  The ranking stays beside it: a list on wide screens, a swipeable dock at the bottom on phones that pulls up into
  the full ranking. Arrow keys (or a swipe on phones) move to the previous or next token in the ranking;
  Esc goes back to the board; `/` jumps to the filter.
- **Settings** (`#settings`): the visitor's Alchemy key, their favourites with a share link and QR code, phone readings, and "Clear my data"
  (two clicks) to remove everything this site saved in the browser, which also turns phone readings off.

## Favourites

A ☆ beside each token (board and token page) adds it to the visitor's favourites, which stay at the top of the board in the chosen sort;
with a divider after them. The ranking beside a token page lists favourites first (in rank order, marked ★, then a divider and the rest); ‹ › arrow keys and swipes follow that order. The list is saved only in the browser
(`favs` in `furnacewatch.v1`, token symbols in lower case). The share link `…/#watch=uni,bnb` carries just
those symbols, never the key; opening it shows the shared list with **Use this list**, **Add to mine** or
**Ignore**, and nothing changes until one is chosen. Unknown symbols in a link are dropped. No account or server.

**Show QR code** (favourites card) draws the share link for a phone camera, which is how to move the list to a phone.
The QR library (qrcode-generator 1.4.4 from cdnjs) loads only then, pinned to its exact file with a SHA-384 hash.
The key has to be pasted again on the other device. Links made by an earlier "Your other devices" card
(`#sync=f:hype,eth;r:…`) still work: their favourites are offered like a shared list.

Longer explanations sit behind a **?** button on each section (leaderboard, token page, profile, "Also burning"), so the page stays short. "How this is measured" is in the leaderboard's ? panel.

Each token page shows a short profile from CoinGecko (description, categories, logo) with links to the project's
website, CoinGecko, the chain's explorer, X, docs and DefiLlama where known. It is fetched when the page opens and kept
for 7 days in the visitor's browser. Data loads every time the page is opened or reloaded; there is no Refresh button.
Project logos on the board and in the ranking come from the same CoinGecko markets call that prices the revenue-based
tokens (one request for all tokens, via each token's `cg`/`gecko` id); they are kept in the browser between visits.

## Check any token

The leaderboard's **filter box** also checks tokens that aren't on the board. Pasting an ERC-20 contract address looks it
up at once; a name or symbol not on the board is searched on Enter or with **Search all tokens** (CoinGecko's free API is
rate-limited, so not on every keystroke). Your checked tokens are listed under the table. Supported chains (17): Ethereum, Base, Arbitrum, BNB Chain, Polygon, Avalanche, OP Mainnet, Linea, ZKsync, Scroll, Unichain, World Chain,
Ink, Soneium, Berachain, Celo and Gnosis. Beyond the first five, the visitor turns that network on in their Alchemy app
(Settings has a prompt they can give a browser assistant to do it). Linea, ZKsync, Scroll, Unichain, World Chain, Ink,
Soneium and Berachain return transfers without a time: the page reads block times from the public node (exact for the
burns table, interpolated between up to 40 blocks per page for daily totals). Gnosis tokens have no dollar values
(DexScreener doesn't list Gnosis). A name or symbol is looked up on CoinGecko (search, then the coin's contract
addresses). A whole pasted address is looked up on every supported chain at once through public nodes (no key needed for
that step). Either way, a token on one supported chain is checked straight away, one on several offers a button per chain.
With the visitor's Alchemy key it reads the token the same way as the curated on-chain tokens
(transfers to the dead and zero addresses as burned, from the zero address as minted, last 365 days; supply from a
public RPC, price from DexScreener) and opens a page for it at `#check=<chain>:<address>`, which can be shared.

- Checked tokens are **never ranked** and never appear on the board or in the ranking beside a token page.
- The page says the figures are unchecked, and warns from the data: burns from many different senders (may be users
  burning, not a programme), fewer than 3 burns in a year, large mints that nearly cancel the burns (⚠ fragile), a
  supply that could not be read.
- Before saving, the address is checked: 0x + 40 hex characters, a contract on that chain, with `decimals()`.
  A curated token's address opens its board page instead. Symbol and name come from the contract.
- Up to 10 checked tokens are kept in the browser (`checked` in `furnacewatch.v1`), with their daily totals;
  **Remove** forgets one and its data.
- A checked token can be starred (☆): it then shows in "Your favourites" and its daily reading on the site, with a
  `#check=` link. It is not in phone readings (those need no key) or in the favourites share link (board tokens only).
- **Ask for a review ↗** opens a prefilled GitHub issue (title "Review request: SYMBOL on Chain", body with the
  contract, chain, link and the page's public figures; never the key). It needs a GitHub account. A checked token
  never joins the board by itself: the team checks that the burns are a recurring, revenue-funded programme, adds it
  to the curated list and publishes; from then on its figures update automatically.

## Dexsport deposit pools (on the DESU page)

DESU's page has an extra card: what Dexsport holds in the smart-contract pools that take deposits from connected
wallets and pay out winnings, on 13 EVM chains. It is context for DESU, not part of the ranking.

- **Pools**: the BNB Chain pool is the one Dexsport's own site names (its `api/v2/setting` `contract_address`);
  the others are contracts created and run by the same operator wallet,
  `0xF69443d6D6b2472B7Cea2BCe59b2a14b471522B0`. The list is in `tools/dexsport-pools.mjs`.
- **History**: `data/dexsport-pools.json`, a point every Monday 00:00 UTC since each pool opened, plus the time of the
  last run. Built by `tools/dexsport-pools.mjs` from public archive nodes (`eth_getBalance` / `balanceOf` at each
  week's block) and DefiLlama weekly prices; stablecoins count as $1. The **Dexsport pools data** workflow adds the new
  week every Monday; "Run workflow" with *full* rebuilds it all (about an hour). No keys or secrets.
- **Today**: read live when the page opens, through the visitor's key on the five networks the key panel lists (Ethereum, BNB Chain, Base, Arbitrum, Polygon) when enabled on the
  key, otherwise through the public node named in the file; valued at the token's latest weekly price.
- **Left out**: Bitcoin, TRON, Solana, TON and other non-EVM networks (Dexsport routes them through a payment processor's
  shared wallets, which can't be attributed to Dexsport); history on opBNB and HyperEVM (no public archive node, so today
  only); OKC (pool empty). DESU itself is most of the value and is left out of the chart until "Include DESU" is pressed.

## Deposits held (on six token pages)

The pages of HYPE, ASTER, GRVT, AVNT, GNS and OVER have a card like Dexsport's: what users have deposited in the
protocol's contracts, the money it trades against or pays out from. Context for the token, not part of the ranking.

- **Source**: DefiLlama's daily figures, `api.llama.fi/protocol/{slug}` (no key), fetched when the page opens and kept in
  memory only. Not read on-chain by the page. Spot-checked on 2026-12-15: Veranta's vault contracts hold $11.5M USDC on
  Base (DefiLlama $11.5M); Gains' gUSDC vault holds $2.3M on Arbitrum (DefiLlama $2.7M USDC on Arbitrum, all vaults).
- **What each one is**: Hyperliquid = USDC in its bridge and on its own chain, with the HLP vault shown on its own and
  not added; Aster = deposits into its trading contracts on four chains; Grvt = deposits through its Ethereum bridge;
  Veranta (AVNT) = its USDC liquidity vault on Base; Gains (GNS) = its vaults on five chains; Overtime = its betting
  pools. Staking of the protocol's own token is left out.
- **Shown**: held now and the change over 30 days, the peak and its date, the largest chain, a chart by token
  (90 days, 1 year, since launch), and today's split by token and by chain.
- **Not shown**: Uniswap, PancakeSwap, PumpSwap and Chainflip pools (traders' liquidity, not deposits), Usual and
  Reserve backing assets, Bitget's exchange reserves. These could come later under their own titles.
- Adding one: an entry in `DEP` in index.html (DefiLlama slug, title, one-line description).

## Table features

Status sits next to the token name. While data loads, a bar above the table counts the tokens ready, and rows still
loading show grey placeholders and a turning ring instead of dashes; a token whose data failed says **Not loaded**.
On a token page, HYPE's "Latest purchases by the fund" lists the latest 25 (other tokens: 50 burns).

Every column header sorts the table (click again to reverse). The search box filters by token, project, chain,
status, or "rev" / "on-chain". The # column always shows the rank by net burn per year.
