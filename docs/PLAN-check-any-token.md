# Plan: "Check any token" (roadmap item 2)

Status: approved and built on 2026-12-11. Differences from this plan: checked tokens got their star later the same day (with name search and "Ask for a review"); the favourites share link carries board tokens only.

## What the visitor gets

A box on the board: pick a chain (Ethereum, Base, Arbitrum, BNB Chain, Polygon) and paste a token contract address.
The site loads that token's burns and mints for the last year through the visitor's own Alchemy key, exactly like the
curated on-chain tokens, and opens a token page for it: net burn per year, trend, status, charts, latest burns, daily
reading. It is **not ranked** and is clearly marked "Not on the curated board: figures unchecked".

## How

- Reuses the on-chain EVM adapter (`sync()`, `readToken()`, `analyse()`); a checked token is a temporary `TOKENS`-like
  entry `{chain, addr, sym, name, src:'evm', adhoc:true}`, with symbol and name read on-chain (`symbol()`, `name()`).
- Its own link: `#check=<chain>:<address>`, so a result can be shared.
- Saved in the browser like the others (daily totals only), with a "Remove" button; at most 10 checked tokens kept.
- Can be starred: it then appears in "Your favourites" (readings on the site; not in phone readings, which are
  keyless tokens only).

## Honesty guards (the board's rules apply)

- Address validated (checksum, contract exists, has `decimals()`), otherwise a plain message.
- Warnings shown above the figures, from the data: burns come from many senders (may be user burns, not a
  programme); one-off burn (fewer than 3 in a year); large mints (⚠ fragile); supply read failed.
- The page states that the token is unchecked and that "burn" here means transfers to the dead or zero address.

## Not in this step

Solana and native coins; ranking checked tokens; a server or shared cache.

## Tests

Mocked-network checks in `tests/sim.test.js`: a valid address loads and is unranked; a bad address, a non-contract
and a disabled network each give their message; the link round-trips; the key never appears in errors or links.
