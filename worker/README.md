# Push helper (Cloudflare Worker)

Daily phone readings are the site's own notifications (Web Push). Two parts:

- **This helper** (`worker.mjs`, Cloudflare Workers free plan + one KV namespace) keeps the list of devices that turned
  readings on: an anonymous push address with its keys, the device's favourites, its above / below-usual bars and
  its mode. No names, emails, IPs or API keys.
- **The daily GitHub job** (`.github/workflows/daily-readings.yml` → `tools/daily.js`) computes the readings with the
  page's own code, reads the device list from the helper, encrypts each notification and sends it, signed with the
  site's VAPID key. Push services accept only notifications signed with that key, so nobody else can send in the
  site's name.

## Try it on this computer first

```
node tools/serve.js 8081 --push          # page + helper at http://localhost:8081, throwaway keys, in memory
# open http://localhost:8081/#settings, star HYPE or ETH, "Turn on", allow notifications
node tools/daily.js --local="<file printed by serve.js>"   # sends today's reading to that browser
```

## Set up (once, owner's account)

1. In this folder, in your own terminal: `npx wrangler login` (browser sign-in to the owner's Cloudflare account).
2. `npx wrangler kv namespace create SUBS` → put the printed id in `wrangler.toml` (`REPLACE_WITH_KV_ID`).
3. `npx wrangler deploy` → note the address, e.g. `https://furnace-watch-push.<account>.workers.dev`.
4. In your own terminal: `node ../tools/push-keys.js` (Windows without node on PATH:
   `& "C:\Program Files\nodejs\node.exe" ..\tools\push-keys.js`). It sets the Worker's ADMIN_TOKEN and VAPID_PUBLIC itself and
   shows the two GitHub secrets once, on screen only (it refuses to run when its output would be captured).
5. GitHub repo → Settings → Secrets and variables → Actions: secrets `VAPID_PRIVATE` and `PUSH_ADMIN_TOKEN`
   (from step 4), and under Variables, `PUSH_API` = the address from step 3. Close the terminal window.
6. In `index.html`, set `PUSH_HELPER` to the same address. Publish.

Keep the VAPID keys: new keys mean every device has to turn readings on again.

## Daily timer (starts the readings at 07:15 UTC)

GitHub's own schedule started the daily job 15-20 hours late, so the helper also has a Cloudflare timer
(`[triggers]` in `wrangler.toml`) that asks GitHub to start it at 07:15 UTC. GitHub's schedule stays as a backup and
sends only if no timer-started run succeeded in the last 24 hours.

1. GitHub → Settings → Developer settings → Fine-grained personal access tokens → Generate new token.
   Name `furnace-watch timer`; repository access: **only** `token-furnace-watch`; permissions: **Actions: Read and
   write** (nothing else). Copy the token.
2. In this folder, in your own terminal: `npx wrangler secret put GH_DISPATCH_TOKEN` and paste it at the prompt
   (Windows without npx on PATH: `& "C:\Program Files\nodejs\npx.cmd" wrangler secret put GH_DISPATCH_TOKEN`).
3. When the token expires, repeat 1-2. Until it is set (or after it expires) the timer does nothing and the backup
   schedule sends late; a refused token shows as an error in the Worker's logs.

## Limits

Free plan: 100,000 requests and 1,000 KV writes a day. Each device writes when it subscribes or changes its
favourites, ratings or mode, so a few hundred active devices fit comfortably.
