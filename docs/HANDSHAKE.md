# Handshake: how work is done on Token Furnace Watch

Read this, then `docs/NOW.md`, then `CLAUDE.md`, before doing anything.

## Who decides

- The founder, 0xhorizon (GitHub `Charles0xhorizonxyz`), owns the project.
- A coordinating session (the "coordinator") handles the founder's projects. Report milestones and decisions to it.
- Founder questions go to the coordinator first, one at a time, with your recommendation first.

## The founder's own go

These need the founder's go, typed by him in this project's own session:

- publishing, or pushing to a public repo;
- any deploy, or any write to a server;
- spending money.

A yes relayed by the coordinator or by any other session is not a go.

## No secrets

- No API key, password or token goes into the repo, a commit, the page source, a URL in the repo, or a log.
- Before any push, run a scan of every tracked file for key patterns and show the result to the coordinator.

## The visitor's Alchemy key

- Each visitor pastes their own key. It is kept in their browser's localStorage only and sent only to Alchemy.
- The page says this plainly, and suggests, optionally, restricting the key to the site's domain in Alchemy's dashboard.
- The founder pastes his key into the page in a browser, never into a file or a chat.

## Never delete

- Move unwanted files into a `To delete/` folder and log the move in `docs/NOW.md`. Git ignores that folder.

## Honest labels

- Rank by net burn (burned minus minted). Flag fragile figures with ⚠.
- Figures estimated from revenue say so at each figure: "estimated from revenue" for PUMP, BONK and CAKE,
  "partly estimated from revenue" for HYPE. A test checks this.
- Leave a token off the board rather than show a misleading number.

## Plain words

- Reports and questions use short, plain sentences.
- Times come from `date`, run in the same command. Without that, the report carries no time.
- Anything not checked is marked "not checked".

## Dev and live

- `main` is what the live site shows (GitHub Pages: https://charles0xhorizonxyz.github.io/token-furnace-watch/).
- All work happens on the `dev` branch and is previewed locally: double-click `preview.cmd`, or run
  `node tools/serve.js`, then open http://localhost:8080/. The preview server listens on this computer only.
- When the founder has seen the local version and agrees, `dev` is merged into `main`, scanned for keys, and pushed
  on his go, typed in this session.

## Working habits

- Run `node tests/sim.test.js` and `node tests/serve.test.js` before every commit. All checks must pass.
  If Node is not on the shell's PATH, call it by its full install path.
- Keep README.md and the page's "How this is measured" section in step with any change to how numbers are calculated.
- Stay in this folder. Other projects on the same computer are not ours to touch.
- Nothing private from the founder's other projects goes into this folder or the page.
- Usage is shared with the founder's other sessions: be economical, and keep state on disk in `docs/NOW.md`.
