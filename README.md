<img src="assets/icon.svg" width="64" height="64" alt="IOTA Analyzer">

# IOTA Analyzer

Independent, fact-verified on-chain analytics platform for **IOTA Rebased Mainnet** (`iota-mainnet`). Built with an English scientific editorial approach, zero hype, and strict isolation from production infrastructure (**Stage 1: €0/month serverless**).

## Core Principles

- **Strict `IOTA` Unit Invariant:** Every native token figure across schemas, scripts, SQL queries, documentation, and UI views is normalized immediately from on-chain 10^-9 raw integers into whole **`IOTA`** (`*_iota` fields).
- **Signal over Noise:** Decomposes raw network throughput into four transparent tiers—System/Consensus, Automated HFT/Perps & Oracles (`REAL Markets`, `Pyth`), Organic DeFi/Bridges/Infra, and Verified Real-World & Enterprise Rails—while separating HFT gas pools from true organic gas-sponsored adoption.
- **Monetary & TVL Reality Checks:** Computes live Epoch burn vs. staking issuance, annualized net inflation, Fisher-adjusted real staking yield, dual Nakamoto Coefficients (voting power vs. raw stake), and direct-RPC unindexed `REAL Markets` USDT0 vaults that DefiLlama currently misses (~82% TVL gap).
- **Honest CEX Accounting:** Tracks publicly evidenced liquid CEX wallets (KuCoin, Gate.io via DefiLlama adapters), explicitly excludes validator staking pools (including Binance's validator `0x6dc06b...`), and discloses exact tracked-supply coverage alongside `seed_pending` venues.

## Repository Structure

| Path | Purpose |
| :--- | :--- |
| [`docs/architecture.md`](docs/architecture.md) | Full technical architecture, PULSE parity matrix, data limits, attribution model, and Stage 1 (€0/mo) → Stage 2 (~€8/mo) hosting blueprint. |
| [`registry/entities.yaml`](registry/entities.yaml) | Live-verified Move package lineages, batch deployers (`salus-platform`), shared rails (`iota-notarization`, `iota-identity`), unindexed vaults, and real-world watchlists. |
| [`registry/cex_wallets.yaml`](registry/cex_wallets.yaml) | Publicly verified CEX liquid custody addresses (KuCoin, Gate.io), explicit validator exclusions, and `seed_pending` venues. |
| [`pipeline/fetch_snapshot.py`](pipeline/fetch_snapshot.py) | Stage 1 live snapshot fetcher (`api.mainnet.iota.cafe`, `graphql.mainnet.iota.cafe`, DefiLlama, Binance/OKX/Bybit/Bitfinex, `iota-trade-scanner.net`, optional Sentio hook). |
| [`pipeline/sentio_queries.sql`](pipeline/sentio_queries.sql) | Ready-to-run Sentio SQL queries for >29-day historical rollups on Sentio's free 200M SU/month tier. |
| [`data/snapshot.json`](data/snapshot.json) | Latest generated live mainnet snapshot. |
| [`docs/prototypes/design-arena-phase1/index.html`](docs/prototypes/design-arena-phase1/index.html) | Blind side-by-side **Design Preference Arena** ("Swiss Technical Editorial" visual exploration). |

## Quick Start — Generate a Live Snapshot

Requires Python 3.12+ and PyYAML:

```bash
pip install -r pipeline/requirements.txt
python pipeline/fetch_snapshot.py
```

This writes a fresh, validated mainnet snapshot to `data/snapshot.json` and logs per-source latency and status under `meta.source_status`.

### Optional: Enable >29-Day Sentio SQL Backfill

IOTA's public GraphQL endpoint retains all historical `Epoch` records back to genesis (Epoch 1, May 2025) but prunes granular `transactionBlocks` after ~29 days. To activate optional >29-day SQL rollups via Sentio's free tier (200M SU/month), set environment variables before running the fetcher:

```bash
export SENTIO_API_KEY="your-sentio-api-key"
export SENTIO_PROJECT_SLUG="your-org/your-project"   # optional override
python pipeline/fetch_snapshot.py
```

When `SENTIO_API_KEY` is unset, the Sentio step is skipped cleanly without affecting live snapshot generation.

## Deployment & Hosting (Stage 1 — €0/month)

IOTA Analyzer deploys completely serverlessly at **€0/month** with **zero contact with any external/production VPS**:

- **Automated Data Refresh (`.github/workflows/refresh-snapshot.yml`):** Runs every **2 hours** (`cron: '15 */2 * * *'`, 360–372 runs/month), verifies Sentio SQL health, required real-world entities (`jumbo-block`, `iota-trade-finance`, `twin-immutable-proof`), file-size budget (`<= 10 MB`), and the strict `IOTA` unit invariant (`0` forbidden unit hits), and commits only when meaningful data changes.
- **Recommended Hosting — Cloudflare Pages (€0/month):** Connect the repository with an empty build command, output directory `web`, and Build watch path `web/*`. Stays safely inside Cloudflare's **500 builds/month** free cap (`<= 372/500`, unlimited bandwidth, global CDN, custom `web/_headers` caching & security headers).
- **Alternative Hosting — GitHub Pages (€0/month, public repo):** Pre-configured in `.github/workflows/deploy-pages.yml` to publish only `web/` on `web/**` pushes and after each successful snapshot refresh (skips cleanly when GitHub Pages is disabled so Cloudflare Pages stays unaffected).
- **Free-Tier Headroom:** Current snapshot is **~1.52 MB** raw (`~353 KB` gzipped) at **~191k SU/run** (`~72M SU/month` = ~36% of Sentio's 200M free tier, with safe headroom even if enriched to `~280k–300k SU/run` = ~50–56%). GitHub Actions is **unlimited** on public repositories (for private free repositories with a 2,000 min/month cap, switch the cron to every 3 hours: `'15 */3 * * *'`).

See the full click-by-click German €0/month Go-Live Playbook (Phase 0–5, PowerShell commands, Cloudflare Pages + Direct Upload, GitHub Pages, DNS/CNAME, OpenGraph check, failure alerts & Troubleshooting FAQ) in [`docs/deployment-stage1.md`](docs/deployment-stage1.md).
