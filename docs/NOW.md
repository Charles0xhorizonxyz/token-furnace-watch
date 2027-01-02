# Now: current state of Token Furnace

Rewrite this file at the end of every session.

Last updated: 2027-01-02 by the Token Furnace session (Telegram retry on dev, not published).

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
- Daily readings run on schedule every day since 2026-12-12, all successful, but GitHub starts them 15-20 hours late
  (00:33, 23:08, 22:53, 03:41 UTC instead of 07:15), so phone readings arrive at night.
- "Check any token" tried on the live site with the founder's key, 2026-12-15: search (PEPE, three chains offered),
  USDC, SHIB, AERO (Base), PEPE, a curated address (opens UNI), bad input, a non-token contract. Test tokens removed
  again; the founder's DAI kept.
- Seventh publish, 2026-12-15, on the founder's go:
  - **Coverage fix**: when one query hit PAGE_CAP sooner than another, 30-day figures mixed windows (USDC showed
    +5.17B "30 days" while it had minted 1.06B more than it burned; VVV's 30-day board columns mixed 7 and 9 days).
    Sums now start where every query has data, and labels say "N-day pace" / "last N days". VVV shows "10-day pace".
  - A wallet with an EIP-7702 delegation (e.g. vitalik.eth) is now called a wallet, not "a contract with no decimals".
  - "Minting is 61,685,631.4× burning" now reads "more than 1,000×".
  - **Extra burn address** (`DEAD_MORE`): SHIB's 0xdead000000000000000042069420694206942069 counts as a dead address for a
    token holding a balance there. Checked SHIB now shows circulating 589,495B (was 999,933B) and 41.0% in dead
    addresses; its 90-day burns include transfers there (567M, was 126M). Other tokens: one extra balance read on a
    public node, no extra key queries.
  - README, page methodology and CLAUDE.md updated; new checks in tests/sim.test.js; all tests pass.
- Eighth publish, 2026-12-15, on the founder's go: **daily readings on time**. The push helper has a Cloudflare timer
  (07:15 UTC, deployed 2026-12-15, version 52d1885e) that starts the "Daily readings" workflow through GitHub's API.
  The workflow's own schedule stays as a backup and skips sending if a run succeeded in the last 24 hours.
  Token stored 2026-12-15 as the Worker secret GH_DISPATCH_TOKEN: fine-grained "furnace-watch timer", only
  token-furnace-watch, Actions read/write. **Expires 2027-12-15**: renew before then (worker/README.md, "Daily timer").
- Ninth publish, 2026-12-15, on the founder's go:
  - **Check any token, no chain to pick**: a pasted address is looked up on every chain at once (public nodes, no key);
    one chain → checked straight away, several → a button per chain. The chain menu is gone.
  - **12 more chains** for Check any token: Avalanche, OP Mainnet, Linea, ZKsync, Scroll, Unichain, World Chain, Ink,
    Soneium, Berachain, Celo, Gnosis (17 in all). Each tested with the founder's key; Mantle, opBNB and Sonic lack
    Alchemy's transfer history, Blast isn't offered, Abstract is being retired. Eight chains return no times: dated from
    the public node; checked against the chain for USDC on Linea (exact to the minute) and World Chain.
  - **Settings**: a prompt visitors can give their browser assistant to turn the networks on in Alchemy (never the key).
    The founder's Alchemy app now has the 16 networks on (done by Claude in Chrome, 2026-12-15).
  - **OVER (Overtime) on the board** (Ethereum): a team wallet burns to 0x…dEaD about monthly, 27 burns in a year;
    ranks #3 at 16.2%/yr. Read on Ethereum only (its L2 burns/mints are a CCIP bridge pool). Caveats in CLAUDE.md.
  - **AVAX** under "Also burning, not on the board yet" (staking issuance outweighs the fee burn).
  - Price fallback: a token with no DexScreener pair on its chain gets DefiLlama's price for its CoinGecko id (OVER).
  - Searched the new chains for burn programmes (DefiLlama + on-chain): nothing else fits yet. LINEA's dual burn needs
    the official burner address and a per-sender filter (notes in CLAUDE.md).
  - Tests: new checks for detection, a no-time chain, the prompt and the price fallback; all pass.
- Tenth publish, 2026-12-15, on the founder's go (e4027d9): **Deposits held** card on the HYPE, ASTER, GRVT, AVNT,
  GNS and OVER pages (the Dexsport card's idea, from DefiLlama's daily figures; no key, no workflow). Chosen with the
  founder from a review of all 20 board tokens: these six hold users' money in contracts. DEX pools (UNI, CAKE, PUMP,
  FLIP), backing assets (USUAL, RSR) and Bitget's reserves were left for later. Veranta's vault and Gains' gUSDC vault
  checked against the chain. Checked live: all six cards and charts load; UNI has no card.

- Eleventh publish, 2026-12-15, on the founder's go (afb9251): on the six pages with a deposits card, the burns / fund
  purchases table comes last, under that card; on every on-chain token page it is a 340px box that scrolls with no
  visible scrollbar and a fixed header row. Checked live on HYPE.
- Twelfth publish, 2026-12-15, on the founder's go (2d2bcac): **renamed Token Furnace, moved to https://tokenfurnace.org**
  (registered at Njalla; DNS set and the domain verified for the GitHub account by Claude in Chrome). `CNAME` file in the
  repo, Pages custom domain set, certificate approved, HTTPS enforced; www and the old github.io address redirect.
  Push helper accepts the new origin (Worker version aae25ea6; the old origin is still listed, harmless). Daily readings
  link to the new address. The 0xHorizon card now links to tokenfurnace.org (0xHorizon repo, 45e1c2b).
- Thirteenth publish, 2026-12-15, on the founder's go (811a5e6): welcome strip instead of the pop-up; "Needs key" links
  to the key box (`#key`); Check any token lives in the leaderboard's filter box (the separate section is gone);
  preview.cmd improved. Checked live: strip shown, no pop-up, 15 "Needs key" links, the search hint works, no errors.
- Working method from now on: build on dev, the founder previews with preview.cmd (http://localhost:8080/), one
  publish when the founder says so.
- Fourteenth publish, 2026-12-15, on the founder's go (4336c0b): **daily post** (tools/social.js) after the phone
  readings, to the Telegram community group @tokenfurnace, topic "Daily burns" (thread 3), and to X once set up. A manual
  "post only" run (named Test post) sends just the post; the backup check ignores it. Test post sent 2026-12-15 (run
  49616909294): Telegram posted. Bot @tokenfurnace_bot, admin with Post messages + Manage topics; its first token was
  shown in a screenshot and was revoked; the new one was stored with tools/telegram-secrets.ps1 (18:35 UTC).
- Fifteenth publish (2026-12-15, 5c47a20): Telegram and X icons in the header beside Settings (t.me/tokenfurnace,
  x.com/tokenfurnaceorg), a Community card in Settings; daily post: deposit lines link to the token's page; X on OAuth 2.0
  (X allows no OAuth 1.0a for apps made since 1 Dec 2026): social.js trades X_REFRESH_TOKEN each run and saves the new one
  with GH_SECRETS_TOKEN (fine-grained, this repo, Secrets read/write only) before posting; runs one at a time;
  tools/bot-secrets.ps1. X account @tokenfurnaceorg (automated, managed by 0xhorizonxyz), developer app "Token Furnace daily
  post", $5 credits (+$5 free until 15 Mar 2027). Test post 20:08 UTC: Telegram posted; X refresh and save worked, the
  post got 403: the console's Access Token → Generate gave DM scopes without tweet.write.

- Sixteenth publish (2026-12-15, 748893a): each token as a hashtag in the daily post (inline on X, a tag line on
  Telegram); the X token's scopes in the log; bot-secrets.ps1 choice 1 signs the bot in through X's Authorize page
  (PKCE: tweet.read tweet.write users.read offline.access), with clipboard retries. Test post (run 49639643629):
  Telegram posted, X refresh saved, X posted on @tokenfurnaceorg. The daily post now goes to both every morning.

- Seventeenth publish (2026-12-16, ab3fe6f): phone layout.
  - Phone layout of the leaderboard header: title, count and ? on one line, the filter box full width below it; the
  progress bar (thicker, full width) comes before the status line, which is left-aligned on a phone.
  - Tables on a phone: a thin horizontal scrollbar (still hidden on desktop); nothing pinned, every column scrolls;
  "Also burning" is 640px wide (scrolls) instead of one word per line, with Token and Chain left-aligned.
  - The "Most tokens use 90 days; BNB uses 365" line and the swipe hint moved into the leaderboard's ? help ("Time
  window" bullet; "On a phone, swipe the table sideways"); the Also burning help says it too.

- Eighteenth publish (2026-12-16, 2a2785f): never twice a day; Jules's portrait.
  - Daily readings: never twice a day. On 2026-12-16 the late backup schedule sent at 02:57 (the timer had never run, so
  its 24-hour check found nothing) and the timer's first run sent again at 07:15: two posts on Telegram and X, two
  phone readings. Now every non-test run checks whether an earlier run actually posted (its "Post to Telegram and X"
  step ran; skipped runs also end as success): the backup looks back 24 hours, timer and manual runs to 00:00 UTC.
  - brand/jules-the-stoker.png and .svg: the bot's portrait (Telegram bot renamed "Jules the Stoker" by the founder).

- Nineteenth publish (2026-12-17, 1bb40e8): highlights; checked live in a real browser (cards show, file served as JSON).
  - OVER's page: one line on why overtime.io shows more burned (its "Live" counter adds 0.17 OVER/sec to the last
  real burn; 2026-12-17 it read 16,880,665 vs 16,736,938 in 0x…dEaD, i.e. ~9.8 days at that rate since the 450K burn).
  - Daily post, deposit lines: "$9.96M held, −$1.49M (−13%) in a day" instead of "$9.96M, −13% in a day" (the founder
  asked whether $9.96M was the withdrawal; it is the balance).
  - Highlights above the board (founder's choices 2026-12-17: all three cards, the post page, favourites first, new-since-
  last-visit dots): Yesterday (the whole daily post: total $ burned, burns, deposits, leaders, "Your tokens"; Past days ▾), Latest burns (by day), Deposit moves 24h; a swipeable row on phones. Past days (30) opens under the cards; no
  separate page (founder, 2026-12-17). Data: data/daily.json,
  written by social.js (DAILY_OUT) and committed to main by the morning job (contents: write). A first file made by hand
  (keyless) is on dev. Waiting on the founder: the bot's ALCHEMY_KEY (bot-secrets.ps1 choice 2) for all 20 tokens.

- Twentieth publish (2026-12-17, 84cd6bf): Dry run option, 20-minute limit. Dry run 50182089381 with the bot's key: 184 s,
  13 tokens burned that day ($2.91M), 12 latest burns, 6 deposit moves, leaders DESU, PUMP, OVER.
  - Daily readings: a "Dry run" option (prints the post and highlights with the bot's key and the time taken; sends and
  saves nothing) and a 20-minute limit, because with ALCHEMY_KEY (stored 2026-12-17 22:56 UTC) every run reads a year
  of history for all 20 tokens.
- Twenty-first publish (2026-12-18, b17504a): share card. Links to tokenfurnace.org show `brand/share-card.png` (furnace logo,
  1200×630) through `og:` / `twitter:` tags; checked live (page tags and image served). Daily posts don't show it: X has no
  link, Telegram previews are off.
- Twenty-second publish (2026-12-19, 1ad8c21): Sector column (`SECTORS`), version in the footer, 0.0.10.3. Checked live.
- Twenty-third publish (2026-12-19, 4c05bb2): X post gives figures for each burn (amount, dollars, ×/vs a typical day);
  version 0.0.10.5. Checked live. First real post with figures: 2026-12-20 07:15 UTC.
- Twenty-fourth publish (2026-12-19, 476c312): Yesterday card in short rows, same height as the other two (scrolls
  inside, no visible bar); Telegram post shows the share card. Version 0.0.10.7. Checked live. First Telegram post with the
  card: 2026-12-20 07:15 UTC.
- Twenty-fifth publish (2026-12-20, a5a5773): Latest burns green / red marker vs usual (complete days only), Yesterday
  labels coloured, Telegram post without the footer line. Version 0.0.10.9. Checked live. Morning run 2026-12-20: Telegram
  card shown (confirmed by the founder), X with figures (comparisons dropped to fit 280).
- Twenty-sixth publish (2026-12-21, 8c89815): dust is not a burn ("ASTER: Burn day. 0.00 ASTER" went out that morning);
  Telegram post without link card or footer (owner's call after seeing the card). Version 0.0.10.11. Checked live.
- Morning runs 2026-12-22 and 23 checked from the logs: one post each on Telegram and X, X token saved, data pushed, no dust burn days;
  the late backup runs of 21 and 22 Dec skipped.
- Twenty-seventh publish (2026-12-23, e8a238c), on the founder's go. Version 0.0.10.13. Checked live:
  - **BONK off the board**: BONK.fun's burns ended in December 2025; DefiLlama only corrected its split on 2026-12-18 (CLAUDE.md, "Decisions").
    Listed under "Also burning, not on the board yet"; hidden from the saved highlights too. 19 tokens now.
  - **Deposit moves** of ±1% or more now make a line in the Telegram and X posts (was ±10%), most dollars first; on X they share one line.
  - **Latest burns**: "▼ net minted" instead of a percentage below −100% (GNS read −2,287%).
  - First post with the 1% rule: 2026-12-24 07:15 UTC, to check.
- Twenty-eighth publish (2026-12-23, efbe1ba), on the founder's go. Version 0.0.10.15. Checked live: HYPE's page says what is burned outside the fund (HyperCore supply cut, HyperEVM priority fees). Context only.
- Twenty-ninth publish (2026-12-29, 7d3e2f6), on the founder's go. Version 0.0.10.17, seen live. **Specks no longer set a token's
  "usual burn"** (`dustRule()`, CLAUDE.md "Dust"): ASTER's 5.51M burn read "▲ 118,063,909.8×". Days under $100, or under 5% of the usual
  burn, don't count (limits raised from $10 / 1% at the founder's request). Dry run 52586116060 with the bot's key: 94 s, posts fine;
  Checked 2026-12-30 in the morning file: ASTER +77% (usual burn about 3.1M); one post each on Telegram and X.
- Thirtieth publish (2026-12-30, 55a290f), on the founder's go after a preview. Version 0.0.10.18, seen live. Latest burns says
  "▲ net burned" instead of a multiple when a token that usually mints more than it burns has a net-burn day (USUAL read "▲ 11.2×").
  The morning job saves it as `nb`; for 2026-12-29 it was added by hand.

## On dev, not published (preview: double-click preview.cmd → http://localhost:8080/)

- Version 0.0.10.19: the daily post tries again (5, 20, 60 s) when it can't connect to Telegram or X, never when the message may have arrived
  (`sendFetch()` in tools/social.js). On 2027-01-02 Telegram failed once with "fetch failed", probably not posted; X, phone and site were fine.
  GitHub still shows such a run as a success (`continue-on-error`). Don't just make it fail: the "already sent" check only looks at
  successful runs, so the backup run would post to X again.

## Not checked

- Checked 2026-12-29 from the logs: every morning run 24-29 Dec posted once on Telegram and X, sent the phone reading and pushed the data;
  the 1% deposit rule works, no BONK; the backup runs of 23 and 28 Dec skipped. Dexsport weekly data committed 21 and 28 Dec.
- iPhone (home-screen app) notifications: not tried on a device yet.

## Waiting on the founder

- On tokenfurnace.org: the Alchemy key is in (founder, 2026-12-23). Still to confirm: favourites set, phone notifications on again (saved
  data stayed with the old address). Then delete the old subscription from the Worker's KV (one key, from the old
  address; it would otherwise send a second copy of each reading).
- Decided 2026-12-23: the card on 0xhorizon.xyz links only to tokenfurnace.org; the Telegram and X links live on the site itself.

- Whether to store an Alchemy key in GitHub secrets so phone readings can include UNI, BNB and the other key tokens.



## Next

1. **TO DO: iPhone test** (founder asked to keep it on the list, 2026-12-23). On a real iPhone: open tokenfurnace.org in Safari,
   Share → Add to Home Screen, open it from the icon, Settings → Turn on, choose "Every day", add HYPE as a favourite; the
   next morning (after 07:15 UTC) a notification should arrive, and tapping it should open the token's page.
2. Publish 0.0.10.19 (founder's go; bring data/ from main first). Runs of 31 Dec and 1 Jan checked: one post each, `nb` saved, backups skipped.
3. Phone readings for the tokens that need a key (would need a key stored in GitHub secrets: the founder's decision).

## Moved to "To delete"

- Nothing yet.
