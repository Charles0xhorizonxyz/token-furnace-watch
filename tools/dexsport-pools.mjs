#!/usr/bin/env node
// Rebuilds data/dexsport-pools.json: weekly balances of Dexsport's deposit pools
// on every EVM chain, valued in USD, from launch to now.
//
// Run:  node tools/dexsport-pools.mjs            (full rebuild)
//       node tools/dexsport-pools.mjs --update   (only add weeks missing from the existing file)
// Needs Node 18+. Uses public archive RPC nodes and DefiLlama prices; no API keys.

import { readFile, writeFile, mkdir } from 'node:fs/promises';

const OUT = new URL('../data/dexsport-pools.json', import.meta.url);
const WEEK = 7 * 86400;
const MONDAY = 4 * 86400; // the Unix epoch is a Thursday; +4 days lands on a Monday
const A6 = '0xabc6895a47137fcfb6c4dfe974a31e33866dd38b';
const OPERATOR = '0xf69443d6d6b2472b7cea2bce59b2a14b471522b0';

// Pools found from Dexsport's own config (api/v2/setting gives the BNB Chain one) and from
// contracts created and operated by the operator wallet above on each chain.
// Tokens are the ones Dexsport's cashier lists for each network.
// price: DefiLlama coin id. Native coins use their wrapped contract for balanceOf-less reads (native: true).
export const CHAINS = [
  { id: 'bsc', dx: 'BNB chain', name: 'BNB Chain', explorer: 'https://bscscan.com/address/',
    rpc: ['https://bsc-mainnet.public.blastapi.io'], batch: 40,
    pools: ['0x59fec88dab27afc0836904231cea7a8601343d3a', A6],
    tokens: [
      ['BNB', null, 18, 'coingecko:binancecoin'],
      ['USDT', '0x55d398326f99059fF775485246999027B3197955', 18, 'stable'],
      ['USDC', '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d', 18, 'stable'],
      ['DESU', '0x32f1518BaAcE69e85b9E5fF844eBd617c52573ac', 18, 'bsc:0x32f1518baace69e85b9e5ff844ebd617c52573ac'],
      ['DAI', '0x1AF3F329e8BE154074D8769D1FFa4eE058B1DBc3', 18, 'stable'],
      ['DOGE', '0xbA2aE424d960c26247Dd6c32edC70B295c744C43', 8, 'coingecko:dogecoin'],
      ['PEPE', '0x25d887Ce7a35172C62FeBFD67a1856F20FaEbB00', 18, 'coingecko:pepe'],
      ['ADA', '0x3EE2200Efb3400fAbB9AacF31297cBdD1d435D47', 18, 'coingecko:cardano'],
      ['ZEC', '0x1Ba42e5193dfA8B03D15dd1B86a3113bbBEF8Eeb', 18, 'coingecko:zcash'],
      ['ASTER', '0x000Ae314E2A2172a039B26378814C252734f556A', 18, 'bsc:0x000ae314e2a2172a039b26378814c252734f556a'],
      ['DOT', '0x8d010bf9C26881788b4e6bf5Fd1bdC358c8F90b8', 18, 'coingecko:polkadot'],
      ['USD1', '0x8d0D000Ee44948FC98c9B98A4FA4921476f08B0d', 18, 'stable'],
      ['BONK', '0xA697e272a73744b343528C3Bc4702F2565b2F422', 5, 'coingecko:bonk'],
      ['MDAO', '0x60322971a672B81BccE5947706D22c19dAeCf6Fb', 18, 'bsc:0x60322971a672b81bcce5947706d22c19daecf6fb'],
      ['BUSD', '0xe9e7CEA3DedcA5984780Bafc599bD69ADd087D56', 18, 'stable'],
    ] },
  { id: 'eth', dx: 'Ethereum', name: 'Ethereum', explorer: 'https://etherscan.io/address/',
    rpc: ['https://eth-mainnet.public.blastapi.io', 'https://eth.drpc.org'], batch: 40,
    pools: [A6],
    tokens: [
      ['ETH', null, 18, 'coingecko:ethereum'],
      ['USDT', '0xdAC17F958D2ee523a2206206994597C13D831ec7', 6, 'stable'],
      ['USDC', '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', 6, 'stable'],
      ['WBTC', '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599', 8, 'coingecko:wrapped-bitcoin'],
      ['PEPE', '0x6982508145454Ce325dDbE47a25d4ec3d2311933', 18, 'coingecko:pepe'],
      ['APE', '0x4d224452801ACEd8B2F0aebE155379bb5D594381', 18, 'coingecko:apecoin'],
      ['SHIB', '0x95aD61b0a150d79219dCF64E1E6Cc01f0B64C4cE', 18, 'coingecko:shiba-inu'],
      ['DAI', '0x6B175474E89094C44Da98b954EedeAC495271d0F', 18, 'stable'],
      ['LINK', '0x514910771AF9Ca656af840dff83E8264EcF986CA', 18, 'coingecko:chainlink'],
      ['PYUSD', '0x6c3ea9036406852006290770BEdFcAbA0e23A0e8', 6, 'stable'],
      ['XAUt', '0x68749665FF8D2d112Fa859AA293F07A622782F38', 6, 'coingecko:tether-gold'],
      ['BGB', '0x54D2252757e1672EEaD234D27B1270728fF90581', 18, 'coingecko:bitget-token'],
      ['UNI', '0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984', 18, 'coingecko:uniswap'],
    ] },
  { id: 'arb', dx: 'Arbitrum', name: 'Arbitrum', explorer: 'https://arbiscan.io/address/',
    rpc: ['https://arbitrum-one.public.blastapi.io'], batch: 40,
    pools: ['0x6ca5b30beecbf6b3ae906e5fc34590a38bfc9a67', A6],
    tokens: [
      ['ETH', null, 18, 'coingecko:ethereum'],
      ['USDC', '0xaf88d065e77c8cC2239327C5EDb3A432268e5831', 6, 'stable'],
      ['USDC.e', '0xFF970A61A04b1cA14834A43f5dE4533eBDDB5CC8', 6, 'stable'],
      ['USDT', '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9', 6, 'stable'],
      ['ARB', '0x912CE59144191C1204E64559FE8253a0e49E6548', 18, 'coingecko:arbitrum'],
      ['PYUSD', '0x46850aD61C2B7d64d08c9C754F45254596696984', 6, 'stable'],
    ] },
  { id: 'polygon', dx: 'Polygon', name: 'Polygon', explorer: 'https://polygonscan.com/address/',
    rpc: ['https://polygon.drpc.org'], batch: 10, pace: 400,
    pools: ['0xb032b2a2e4d3d8e7340a667e24de723a7e4db716', A6],
    tokens: [
      ['POL', null, 18, 'pol'],
      ['USDT', '0xc2132D05D31c914a87C6611C10748AEb04B58e8F', 6, 'stable'],
      ['USDC', '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359', 6, 'stable'],
      ['USDC.e', '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174', 6, 'stable'],
    ] },
  { id: 'base', dx: 'Base', name: 'Base', explorer: 'https://basescan.org/address/',
    rpc: ['https://mainnet.base.org', 'https://base-mainnet.public.blastapi.io'], batch: 40,
    pools: [A6],
    tokens: [
      ['ETH', null, 18, 'coingecko:ethereum'],
      ['USDC', '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', 6, 'stable'],
      ['PONKE', '0x4A0c64af541439898448659AEdcEC8E8e819FC53', 18, 'base:0x4a0c64af541439898448659aedcec8e8e819fc53'],
    ] },
  { id: 'avax', dx: 'Avalanche', name: 'Avalanche', explorer: 'https://snowtrace.io/address/',
    rpc: ['https://api.avax.network/ext/bc/C/rpc'], batch: 20, pace: 200,
    pools: ['0x5168d14786a852edbfcce3173c32cfca3577135f', A6],
    tokens: [
      ['AVAX', null, 18, 'coingecko:avalanche-2'],
      ['USDC', '0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E', 6, 'stable'],
      ['USDT', '0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7', 6, 'stable'],
    ] },
  { id: 'op', dx: 'Optimism', name: 'Optimism', explorer: 'https://optimistic.etherscan.io/address/',
    rpc: ['https://optimism.drpc.org', 'https://mainnet.optimism.io'], batch: 10, pace: 300,
    pools: [A6],
    tokens: [
      ['ETH', null, 18, 'coingecko:ethereum'],
      ['USDC', '0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85', 6, 'stable'],
      ['USDC.e', '0x7F5c764cBc14f9669B88837ca1490cCa17c31607', 6, 'stable'],
      ['USDT', '0x94b008aA00579c1307B0EF2c499aD98a8ce58e58', 6, 'stable'],
      ['OP', '0x4200000000000000000000000000000000000042', 18, 'coingecko:optimism'],
      ['WLD', '0xdC6fF44d5d932Cbd77B52E5612Ba0529DC6226F1', 18, 'coingecko:worldcoin-wld'],
    ] },
  { id: 'linea', dx: 'Linea', name: 'Linea', explorer: 'https://lineascan.build/address/',
    rpc: ['https://rpc.linea.build'], batch: 40,
    pools: [A6],
    tokens: [
      ['USDT', '0xA219439258ca9da29E9Cc4cE5596924745e12B93', 6, 'stable'],
      ['USDC', '0x176211869cA2b568f2A7D4EE941E073a821EE1ff', 6, 'stable'],
    ] },
  { id: 'chiliz', dx: 'Chiliz Chain', name: 'Chiliz', explorer: 'https://chiliscan.com/address/',
    rpc: ['https://rpc.chiliz.com'], batch: 10, pace: 200,
    pools: ['0x6ca5b30beecbf6b3ae906e5fc34590a38bfc9a67'],
    tokens: [
      ['CHZ', null, 18, 'coingecko:chiliz'],
      ['PSG', '0xFe1d4A935df7A4A52F835f6104C97AF9D72217f2', 18, 'coingecko:paris-saint-germain-fan-token'],
      ['BAR', '0x1589248b4B61ed472cc21CA1F2114d93ab6910D5', 18, 'coingecko:fc-barcelona-fan-token'],
      ['JUV', '0xeAf368DAdC22524deF47E8A1C26bFC17AC16E6F5', 18, 'coingecko:juventus-fan-token'],
      ['CITY', '0x7Bd6242D775fAEf1d50B2aA18C2FBF329BDDF295', 18, 'coingecko:manchester-city-fan-token'],
      ['ATM', '0x7da0eB973D982FFcA095E80437F5e37459a95C67', 18, 'coingecko:atletico-madrid'],
      ['ACM', '0x062F6004FD0BF204D272Ff115E5b84F7A01489D1', 18, 'coingecko:ac-milan-fan-token'],
      ['INTER', '0x1b3385A26214057bB7e27c173ee2D14201752e73', 18, 'coingecko:inter-milan-fan-token'],
      ['ASR', '0x0Ac7bf9783CA1dcd86A39B5a2607160D29256EB0', 18, 'coingecko:as-roma-fan-token'],
      ['OG', '0xb3f2E39Acc68F98229B2587361a8cE30aCDf0442', 18, 'coingecko:og-fan-token'],
      ['AFC', '0x76088F3eD5dC655De9295D93868ec1EeC654A615', 18, 'coingecko:arsenal-fan-token'],
      ['GAL', '0x770da1e5dDB22f3Ccc2482493BD9B10A7A8A38Ae', 18, 'coingecko:galatasaray-fan-token'],
      ['POR', '0x013F2407c6eF765F1199f8818B805121F269F5b8', 18, 'coingecko:portugal-national-team-fan-token'],
      ['ARG', '0x4394886B1eec08Fe88681462914702dC99D97Eb7', 18, 'coingecko:argentine-football-association-fan-token'],
    ] },
  { id: 'boba', dx: 'Boba', name: 'Boba', explorer: 'https://bobascan.com/address/',
    rpc: ['https://mainnet.boba.network'], batch: 10, pace: 200,
    pools: [A6],
    tokens: [['USDT', '0x5DE1677344D3Cb0D7D465c10b72A8f60699C062d', 6, 'stable']] },
  { id: 'metis', dx: 'Metis', name: 'Metis', explorer: 'https://andromeda-explorer.metis.io/address/',
    rpc: ['https://andromeda.metis.io/?owner=1088'], batch: 40,
    pools: [A6],
    tokens: [['METIS', null, 18, 'coingecko:metis-token']] },
  // No public archive node found for these two: they show today's balance only.
  { id: 'opbnb', dx: 'opBNB', name: 'opBNB', explorer: 'https://opbnb.bscscan.com/address/', noHistory: true,
    rpc: ['https://opbnb-rpc.publicnode.com'], batch: 40,
    pools: [A6],
    tokens: [
      ['BNB', null, 18, 'coingecko:binancecoin'],
      ['ETH', '0xE7798f023fC62146e8Aa1b36Da45fb70855a77Ea', 18, 'coingecko:ethereum'],
      ['USDT', '0x9e5AAC1Ba1a2e6aEd6b32689DFcF62A509Ca96f3', 18, 'stable'],
    ] },
  { id: 'hyperevm', dx: 'HyperEVM', name: 'HyperEVM', explorer: 'https://hyperevmscan.io/address/', noHistory: true,
    rpc: ['https://rpc.hyperliquid.xyz/evm'], batch: 10,
    pools: [A6],
    tokens: [['HYPE', null, 18, 'coingecko:hyperliquid']] },
];

// ---------- JSON-RPC ----------
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function rpcPost(url, part) {
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify(part.map(([m, p], id) => ({ jsonrpc: '2.0', id, method: m, params: p }))) });
  const j = await res.json();
  const r = new Array(part.length).fill(null);
  if (Array.isArray(j)) for (const x of j) if (x && 'result' in x) r[x.id] = x.result;
  return r;
}
// Public nodes rate-limit: pace the batches, back off on failure, and retry only the calls that came back empty.
async function rpcBatch(chain, reqs) {
  const out = new Array(reqs.length).fill(null);
  for (let i = 0; i < reqs.length; i += chain.batch) {
    const idx = []; for (let k = i; k < Math.min(i + chain.batch, reqs.length); k++) idx.push(k);
    let todo = idx;
    for (let a = 0; a < 9 && todo.length; a++) {
      const url = chain.rpc[a % chain.rpc.length];
      try { const r = await rpcPost(url, todo.map(k => reqs[k])); todo.forEach((k, n) => { if (r[n] != null) out[k] = r[n]; }); } catch {}
      todo = todo.filter(k => out[k] == null);
      if (todo.length) await sleep(Math.min(30000, 1000 * 2 ** a));
    }
    if (todo.length) throw new Error(`${chain.name}: RPC kept failing`);
    if (chain.pace) await sleep(chain.pace);
  }
  return out;
}
const hex = n => '0x' + n.toString(16);
const one = async (chain, m, p) => (await rpcBatch(chain, [[m, p]]))[0];
const blockTs = async (chain, nums) =>
  (await rpcBatch(chain, nums.map(n => ['eth_getBlockByNumber', [hex(n), false]]))).map(b => parseInt(b.timestamp, 16));

// First block where any pool has code.
async function creationBlock(chain, head) {
  let created = head;
  for (const p of chain.pools) {
    const code = await one(chain, 'eth_getCode', [p, hex(head)]);
    if (!code || code.length <= 2) continue;
    let lo = 0, hi = head;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      const c = await one(chain, 'eth_getCode', [p, hex(mid)]);
      if (c && c.length > 2) hi = mid; else lo = mid + 1;
    }
    created = Math.min(created, lo);
  }
  return created;
}

// Block at or just before each timestamp, by repeated interpolation.
async function blocksAt(chain, targets, known) {
  const found = new Array(targets.length).fill(null);
  for (let round = 0; round < 12; round++) {
    known.sort((a, b) => a[0] - b[0]);
    const need = [];
    targets.forEach((t, i) => {
      if (found[i] != null) return;
      let j = known.findIndex(k => k[1] >= t); if (j <= 0) j = 1;
      const [b0, s0] = known[j - 1], [b1, s1] = known[j];
      if (Math.abs(s0 - t) < 1800) return void (found[i] = b0);
      if (Math.abs(s1 - t) < 1800) return void (found[i] = b1);
      if (b1 - b0 <= 1) return void (found[i] = b0);
      let g = Math.round(b0 + (t - s0) * (b1 - b0) / Math.max(1, s1 - s0));
      need.push(Math.min(b1 - 1, Math.max(b0 + 1, g)));
    });
    if (!need.length) break;
    const uniq = [...new Set(need)];
    const ts = await blockTs(chain, uniq);
    uniq.forEach((b, k) => known.push([b, ts[k]]));
  }
  return targets.map((t, i) => found[i] ?? known.reduce((best, k) => Math.abs(k[1] - t) < Math.abs(best[1] - t) ? k : best)[0]);
}

async function balancesAt(chain, blocks) {
  const reqs = [];
  for (const b of blocks) for (const p of chain.pools) for (const [, addr] of chain.tokens)
    reqs.push(addr == null ? ['eth_getBalance', [p, hex(b)]]
      : ['eth_call', [{ to: addr, data: '0x70a08231' + p.slice(2).padStart(64, '0') }, hex(b)]]);
  const res = await rpcBatch(chain, reqs);
  const amounts = Object.fromEntries(chain.tokens.map(([s]) => [s, new Array(blocks.length).fill(0)]));
  let k = 0;
  for (let w = 0; w < blocks.length; w++) for (const _ of chain.pools) for (const [s, , dec] of chain.tokens) {
    const v = res[k++];
    if (v && v !== '0x') amounts[s][w] += Number(BigInt(v)) / 10 ** dec;
  }
  return amounts;
}

// ---------- prices (DefiLlama, weekly) ----------
async function llamaWeekly(id, start) {
  const span = Math.max(1, Math.floor((Date.now() / 1000 - start) / WEEK) - 1);
  for (let a = 0; a < 4; a++) {
    try {
      const r = await fetch(`https://coins.llama.fi/chart/${id}?start=${start}&span=${span}&period=1w`);
      if (r.ok) { const v = Object.values((await r.json()).coins || {})[0]; return v ? v.prices.map(p => [p.timestamp, p.price]) : []; }
    } catch {}
    await sleep(2000 * (a + 1));
  }
  return [];
}
async function llamaNow(ids) {
  const r = await fetch(`https://coins.llama.fi/prices/current/${ids.join(',')}`);
  const j = await r.json();
  return Object.fromEntries(Object.entries(j.coins || {}).map(([k, v]) => [k, v.price]));
}
function priceAt(series, ts, nowTs, nowPrice) {
  if (!series.length) return nowPrice ?? 0;
  const last = series.at(-1);
  if (ts > last[0]) { // between the last weekly point and now: interpolate towards today's price
    if (nowPrice == null) return last[1];
    return last[1] + (nowPrice - last[1]) * Math.min(1, (ts - last[0]) / Math.max(1, nowTs - last[0]));
  }
  let best = series[0];
  for (const p of series) if (Math.abs(p[0] - ts) < Math.abs(best[0] - ts)) best = p;
  return best[1];
}

// ---------- main ----------
async function main() {
  const update = process.argv.includes('--update');
  let prev = null;
  if (update) try { prev = JSON.parse(await readFile(OUT, 'utf8')); } catch {}

  const nowTs = Math.floor(Date.now() / 1000);
  const lastMonday = Math.floor((nowTs - MONDAY) / WEEK) * WEEK + MONDAY;
  const chains = [], failed = [];
  for (const chain of CHAINS) try {
    const head = parseInt(await one(chain, 'eth_blockNumber', []), 16);
    const [headTs] = await blockTs(chain, [head]);
    const entry = { id: chain.id, name: chain.name, explorer: chain.explorer, pools: chain.pools,
      rpc: chain.rpc[0], noHistory: !!chain.noHistory,
      tokens: chain.tokens.map(([s, a, d, p]) => ({ s, a, d, p })) };
    if (chain.noHistory) {
      const nowAmt = await balancesAt(chain, [head]);
      Object.assign(entry, { weeks: [headTs], blocks: [head], amounts: nowAmt });
      chains.push(entry); console.log(chain.name, 'today only'); continue;
    }

    const old = prev?.chains?.find(c => c.id === chain.id && !c.noHistory);
    let created, weeks, blocks, amounts;
    if (old && old.weeks.length) {
      created = old.created;
      const keep = old.weeks.filter(t => t < lastMonday); // drop the old "now" point and the current week
      weeks = [...keep]; for (let t = (keep.at(-1) ?? lastMonday - WEEK) + WEEK; t <= lastMonday; t += WEEK) weeks.push(t);
      const n0 = keep.length;
      const newBlocks = await blocksAt(chain, weeks.slice(n0), [[old.blocks[n0 - 1] ?? created, keep.at(-1) ?? 0], [head, headTs]]);
      blocks = [...old.blocks.slice(0, n0), ...newBlocks];
      const add = await balancesAt(chain, newBlocks);
      amounts = Object.fromEntries(chain.tokens.map(([s]) => [s, [...(old.amounts[s] || new Array(n0).fill(0)).slice(0, n0), ...add[s]]]));
    } else {
      created = await creationBlock(chain, head);
      const [cTs] = await blockTs(chain, [created]);
      weeks = []; for (let t = Math.ceil((cTs - MONDAY) / WEEK) * WEEK + MONDAY; t <= lastMonday && t < headTs; t += WEEK) weeks.push(t);
      blocks = await blocksAt(chain, weeks, [[created, cTs], [head, headTs]]);
      amounts = await balancesAt(chain, blocks);
    }
    // today's point
    const nowAmt = await balancesAt(chain, [head]);
    weeks.push(headTs); blocks.push(head);
    for (const s of Object.keys(amounts)) amounts[s].push(nowAmt[s][0]);
    Object.assign(entry, { created, weeks, blocks, amounts });
    chains.push(entry);
    console.log(chain.name, weeks.length, 'points');
  } catch (e) {
    // One chain failing doesn't stop the others: keep its last data, if any, and say so in the log.
    failed.push(chain.name); console.error('FAILED', chain.name, e.message);
    const old = prev?.chains?.find(c => c.id === chain.id);
    if (old) chains.push(old);
  }
  if (!chains.length || failed.length > CHAINS.length / 2) throw new Error('too many chains failed: ' + failed.join(', '));

  // prices
  const ids = [...new Set(CHAINS.flatMap(c => c.tokens.map(t => t[3])).filter(p => p !== 'stable'))];
  const start = Math.min(...chains.filter(c => c.weeks.length).map(c => c.weeks[0])) - WEEK;
  const series = {};
  for (const id of ids) {
    if (id === 'pol') { // MATIC until the POL migration (4 Sep 2024), POL after
      const cut = Date.UTC(2024, 8, 4) / 1000;
      const a = await llamaWeekly('coingecko:matic-network', start), b = await llamaWeekly('coingecko:polygon-ecosystem-token', cut - WEEK);
      series[id] = [...a.filter(p => p[0] < cut), ...b.filter(p => p[0] >= cut)];
    } else series[id] = await llamaWeekly(id, start);
    await sleep(300);
  }
  const now = await llamaNow([...ids.filter(i => i !== 'pol'), 'coingecko:polygon-ecosystem-token']);
  now.pol = now['coingecko:polygon-ecosystem-token'];
  // Fallback for tokens DefiLlama doesn't price: Dexsport's own cashier price list.
  const dxNow = {};
  for (const c of CHAINS) {
    try {
      const j = await (await fetch(`https://dexsport.io/api/v1/currencies?q=&network=${encodeURIComponent(c.dx)}`)).json();
      for (const [s, v] of Object.entries(j)) dxNow[c.id + ':' + s] = +v.price || null;
    } catch {}
  }

  // USD value per chain, token and point
  for (const c of chains) {
    c.usd = {};
    for (const t of c.tokens) {
      const amt = c.amounts[t.s] || [];
      c.usd[t.s] = amt.map((a, i) => {
        if (!a) return 0;
        const ts = c.weeks[i];
        const nowPx = now[t.p] ?? dxNow[c.id + ':' + t.s];
        const px = t.p === 'stable' ? 1 : priceAt(series[t.p] || [], ts, nowTs, nowPx);
        return Math.round(a * px);
      });
      c.amounts[t.s] = amt.map(a => +a.toPrecision(6));
    }
  }
  const nowPrices = Object.fromEntries(ids.map(i => [i, now[i] ?? null]));
  const out = { generated: new Date().toISOString(), operator: OPERATOR,
    note: 'Weekly (Monday 00:00 UTC) balances of Dexsport deposit pools, plus a final point at generation time. USD from DefiLlama weekly prices; stablecoins at $1.',
    nowPrices, failed, chains };
  await mkdir(new URL('../data/', import.meta.url), { recursive: true });
  await writeFile(OUT, JSON.stringify(out));
  console.log('wrote', OUT.pathname);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e); process.exit(1); });
