# Predict

A prediction market platform where users can trade on the outcome of real-world events. Polymarket-style MVP built with Next.js.

## Features

- **Market browsing** — 6 seeded markets across crypto, politics, tech, science, economics, and entertainment
- **YES/NO trading** — Buy and sell outcome shares at pool-determined prices with slippage
- **AMM pricing** — Pool-based automated market maker. Price = opposite pool / total pool
- **Portfolio tracking** — Live positions, P&L, and trade history
- **Market resolution** — Admin resolves markets; winning positions paid at $1.00 per share
- **Dark theme** — Polymarket-inspired design with Tailwind CSS

## Stack

| Layer | Tech |
|---|---|
| Frontend | Next.js 14 (App Router), React 18, Tailwind CSS |
| Backend | Next.js API routes |
| Database | SQLite (better-sqlite3) |
| Auth | Simple localStorage-based (username only) |

No blockchain, no wallet, no external services. Runs fully self-contained.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

On first run, the database auto-seeds with 6 sample markets and 2 users (`admin` / `demo`).

## Project Structure

```
src/
├── app/
│   ├── page.tsx                  # Market list (homepage)
│   ├── layout.tsx                # Root layout + nav
│   ├── globals.css               # Dark theme + component classes
│   ├── market/[id]/page.tsx      # Market detail + trade panel
│   ├── portfolio/page.tsx        # Positions + trade history
│   ├── admin/page.tsx            # Create & resolve markets
│   └── api/                      # REST API routes
│       ├── markets/              # GET (list), POST (create)
│       ├── markets/[id]/         # GET (detail), PATCH (resolve)
│       ├── markets/[id]/trade/   # POST (buy/sell)
│       ├── users/[id]/           # GET user
│       ├── users/[id]/positions/ # GET positions
│       ├── users/[id]/trades/    # GET trade history
│       ├── auth/                 # POST login/register
│       └── categories/           # GET categories
├── components/
│   ├── Navbar.tsx
│   ├── MarketCard.tsx
│   └── UserContext.tsx
└── lib/
    └── db.ts                     # Database schema, AMM logic, queries
```

## API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/markets?category=` | List markets |
| POST | `/api/markets` | Create market |
| GET | `/api/markets/[id]` | Market detail |
| PATCH | `/api/markets/[id]` | Resolve market (`{ action: "resolve", outcome: "YES"|"NO" }`) |
| POST | `/api/markets/[id]/trade` | Execute trade (`{ userId, outcome, amount, action: "BUY"|"SELL" }`) |
| POST | `/api/auth` | Login/register (`{ username }`) |
| GET | `/api/users/[id]/positions` | User positions with P&L |
| GET | `/api/users/[id]/trades` | Trade history |
| GET | `/api/categories` | List categories |

## How the AMM works

Each market has two pools: `yes_pool` and `no_pool`, representing the number of shares in the AMM.

- **Price(YES)** = `no_pool / (yes_pool + no_pool)` (in dollars per share)
- **Buying YES shares**: removes shares from `yes_pool`, adds cost to `no_pool`
- **Slippage**: cost = shares × price × (1 + shares / total_pool)

After each trade, pools rebalance and the price updates for the next trade.
