import Database from 'better-sqlite3';
import path from 'path';
import { v4 as uuid } from 'uuid';

const DB_PATH = path.join(process.cwd(), 'predict.db');

let db: Database.Database;

function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema(db);
    seedIfEmpty(db);
  }
  return db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      balance REAL NOT NULL DEFAULT 1000.0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS markets (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'general',
      volume REAL NOT NULL DEFAULT 0,
      liquidity REAL NOT NULL DEFAULT 1000,
      yes_pool REAL NOT NULL DEFAULT 500,
      no_pool REAL NOT NULL DEFAULT 500,
      resolved TEXT CHECK(resolved IN ('YES','NO',NULL)) DEFAULT NULL,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      resolved_at TEXT
    );

    CREATE TABLE IF NOT EXISTS positions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      market_id TEXT NOT NULL,
      outcome TEXT NOT NULL CHECK(outcome IN ('YES','NO')),
      shares REAL NOT NULL DEFAULT 0,
      avg_price REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (market_id) REFERENCES markets(id),
      UNIQUE(user_id, market_id, outcome)
    );

    CREATE TABLE IF NOT EXISTS trades (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      market_id TEXT NOT NULL,
      outcome TEXT NOT NULL CHECK(outcome IN ('YES','NO')),
      shares REAL NOT NULL,
      price REAL NOT NULL,
      cost REAL NOT NULL,
      action TEXT NOT NULL CHECK(action IN ('BUY','SELL')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (market_id) REFERENCES markets(id)
    );
  `);
}

function seedIfEmpty(db: Database.Database) {
  const count = db.prepare('SELECT COUNT(*) as c FROM markets').get() as { c: number };
  if (count.c > 0) return;

  const adminId = uuid();
  db.prepare('INSERT INTO users (id, username, balance) VALUES (?, ?, ?)').run(adminId, 'admin', 10000);
  db.prepare('INSERT INTO users (id, username, balance) VALUES (?, ?, ?)').run(uuid(), 'demo', 5000);

  const markets = [
    {
      id: uuid(),
      title: 'Will Bitcoin reach $100,000 by end of 2026?',
      description: 'This market resolves to YES if the price of Bitcoin (BTC) reaches or exceeds $100,000 USD on any major exchange (Coinbase, Binance, or Kraken) at any point before December 31, 2026 23:59 UTC.',
      category: 'crypto',
      volume: 245680,
      liquidity: 50000,
      yes_pool: 31000,
      no_pool: 19000,
      created_by: adminId,
    },
    {
      id: uuid(),
      title: 'Will Democrats win the 2028 US Presidential Election?',
      description: 'This market resolves to YES if the Democratic Party nominee wins the 2028 United States presidential election.',
      category: 'politics',
      volume: 892400,
      liquidity: 150000,
      yes_pool: 72000,
      no_pool: 78000,
      created_by: adminId,
    },
    {
      id: uuid(),
      title: 'Will Apple release a foldable iPhone before 2027?',
      description: 'This market resolves to YES if Apple Inc. announces or releases a foldable iPhone on or before December 31, 2026.',
      category: 'tech',
      volume: 124300,
      liquidity: 30000,
      yes_pool: 18000,
      no_pool: 12000,
      created_by: adminId,
    },
    {
      id: uuid(),
      title: 'Will the Fed cut rates more than 2x in 2026?',
      description: 'Resolves YES if the Federal Reserve cuts the federal funds rate more than two times during calendar year 2026.',
      category: 'economics',
      volume: 567800,
      liquidity: 80000,
      yes_pool: 45000,
      no_pool: 35000,
      created_by: adminId,
    },
    {
      id: uuid(),
      title: 'Will a movie gross $3B+ at the global box office in 2026?',
      description: 'Resolves YES if any single film released in 2026 surpasses $3 billion in global box office revenue.',
      category: 'entertainment',
      volume: 89200,
      liquidity: 20000,
      yes_pool: 8000,
      no_pool: 12000,
      created_by: adminId,
    },
    {
      id: uuid(),
      title: 'Will SpaceX reach Mars with crew before 2030?',
      description: 'Resolves YES if SpaceX successfully lands a crewed mission on Mars before January 1, 2030.',
      category: 'science',
      volume: 341200,
      liquidity: 45000,
      yes_pool: 15000,
      no_pool: 30000,
      created_by: adminId,
    },
  ];

  const insertMarket = db.prepare(`
    INSERT INTO markets (id, title, description, category, volume, liquidity, yes_pool, no_pool, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const m of markets) {
    insertMarket.run(m.id, m.title, m.description, m.category, m.volume, m.liquidity, m.yes_pool, m.no_pool, m.created_by);
  }
}

// --- Market queries ---

export interface Market {
  id: string;
  title: string;
  description: string;
  category: string;
  volume: number;
  liquidity: number;
  yes_pool: number;
  no_pool: number;
  resolved: 'YES' | 'NO' | null;
  created_by: string;
  created_at: string;
  resolved_at: string | null;
  yes_price: number;
  no_price: number;
}

function hydrateMarket(row: any): Market {
  const k = row.liquidity;
  const yes = row.yes_pool;
  const no = row.no_pool;
  // Constant product AMM: k = yes * no => price = no / (yes + no)
  const total = yes + no;
  return {
    ...row,
    yes_price: total > 0 ? Math.round((no / total) * 10000) / 100 : 50,
    no_price: total > 0 ? Math.round((yes / total) * 10000) / 100 : 50,
  };
}

export function getMarkets(category?: string): Market[] {
  const d = getDb();
  let rows;
  if (category && category !== 'all') {
    rows = d.prepare('SELECT * FROM markets WHERE category = ? ORDER BY volume DESC').all(category);
  } else {
    rows = d.prepare('SELECT * FROM markets ORDER BY volume DESC').all();
  }
  return (rows as any[]).map(hydrateMarket);
}

export function getMarket(id: string): Market | null {
  const d = getDb();
  const row = d.prepare('SELECT * FROM markets WHERE id = ?').get(id) as any;
  if (!row) return null;
  return hydrateMarket(row);
}

export function createMarket(data: {
  title: string;
  description: string;
  category: string;
  liquidity: number;
  created_by: string;
}): Market {
  const d = getDb();
  const id = uuid();
  const half = data.liquidity / 2;
  d.prepare(`INSERT INTO markets (id, title, description, category, liquidity, yes_pool, no_pool, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(id, data.title, data.description, data.category, data.liquidity, half, half, data.created_by);
  return getMarket(id)!;
}

export function resolveMarket(id: string, outcome: 'YES' | 'NO'): Market {
  const d = getDb();
  const market = getMarket(id);
  if (!market || market.resolved) throw new Error('Cannot resolve');

  // Pay out winners
  const winningOutcome = outcome;
  const positions = d.prepare('SELECT * FROM positions WHERE market_id = ? AND outcome = ?').all(id, winningOutcome) as any[];

  const updateUser = d.prepare('UPDATE users SET balance = balance + ? WHERE id = ?');
  const updatePosition = d.prepare('UPDATE positions SET shares = 0 WHERE id = ?');

  for (const pos of positions) {
    updateUser.run(pos.shares, pos.user_id); // each share = $1
    updatePosition.run(pos.id);
  }

  d.prepare('UPDATE markets SET resolved = ?, resolved_at = datetime(?) WHERE id = ?').run(outcome, new Date().toISOString(), id);
  return getMarket(id)!;
}

// --- AMM trading ---

export function buyShares(userId: string, marketId: string, outcome: 'YES' | 'NO', amount: number): {
  shares: number;
  cost: number;
  avgPrice: number;
} {
  const d = getDb();
  const market = getMarket(marketId);
  if (!market || market.resolved) throw new Error('Market not available');

  const user = d.prepare('SELECT * FROM users WHERE id = ?').get(userId) as any;
  if (!user) throw new Error('User not found');

  // Simple AMM: shares trade at current pool-ratio price with slight slippage
  const shares = amount;
  const total = market.yes_pool + market.no_pool;
  let newYes: number, newNo: number, cost: number;

  if (outcome === 'YES') {
    newYes = market.yes_pool - shares;
    if (newYes <= 0) throw new Error('Not enough liquidity');
    const price = market.no_pool / total;
    const slippage = 1 + shares / total;
    cost = Math.round(shares * price * slippage * 100) / 100;
    newNo = market.no_pool + cost;
  } else {
    newNo = market.no_pool - shares;
    if (newNo <= 0) throw new Error('Not enough liquidity');
    const price = market.yes_pool / total;
    const slippage = 1 + shares / total;
    cost = Math.round(shares * price * slippage * 100) / 100;
    newYes = market.yes_pool + cost;
  }

  const avgPriceCents = Math.round((cost / shares) * 100);
  const avgPriceDollars = avgPriceCents / 100;

  if (user.balance < cost) throw new Error('Insufficient balance');

  // Execute trade
  const tradeId = uuid();
  d.prepare('UPDATE users SET balance = balance - ? WHERE id = ?').run(cost, userId);
  d.prepare('UPDATE markets SET yes_pool = ?, no_pool = ?, volume = volume + ? WHERE id = ?')
    .run(Math.round(newYes * 100) / 100, Math.round(newNo * 100) / 100, cost, marketId);

  // Upsert position
  const existing = d.prepare('SELECT * FROM positions WHERE user_id = ? AND market_id = ? AND outcome = ?')
    .get(userId, marketId, outcome) as any;

  if (existing) {
    const totalShares = existing.shares + shares;
    const newAvgPrice = existing.shares > 0
      ? Math.round(((existing.avg_price * existing.shares + avgPriceDollars * shares) / totalShares) * 100) / 100
      : avgPriceDollars;
    d.prepare('UPDATE positions SET shares = ?, avg_price = ? WHERE id = ?')
      .run(totalShares, newAvgPrice, existing.id);
  } else {
    d.prepare('INSERT INTO positions (id, user_id, market_id, outcome, shares, avg_price) VALUES (?, ?, ?, ?, ?, ?)')
      .run(uuid(), userId, marketId, outcome, shares, avgPriceDollars);
  }

  d.prepare('INSERT INTO trades (id, user_id, market_id, outcome, shares, price, cost, action) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(tradeId, userId, marketId, outcome, shares, avgPriceCents, cost, 'BUY');

  return { shares: Math.round(shares * 100) / 100, cost, avgPrice: avgPriceCents };
}

export function sellShares(userId: string, marketId: string, outcome: 'YES' | 'NO', shares: number): {
  revenue: number;
  avgPrice: number;
} {
  const d = getDb();
  const market = getMarket(marketId);
  if (!market || market.resolved) throw new Error('Market not available');

  const position = d.prepare('SELECT * FROM positions WHERE user_id = ? AND market_id = ? AND outcome = ?')
    .get(userId, marketId, outcome) as any;
  if (!position || position.shares < shares) throw new Error('Insufficient shares');

  const total = market.yes_pool + market.no_pool;
  let newYes: number, newNo: number, revenue: number;

  if (outcome === 'YES') {
    newYes = market.yes_pool + shares;
    const price = market.no_pool / total;
    const slippage = 1 - shares / total;
    revenue = Math.round(shares * price * slippage * 100) / 100;
    newNo = market.no_pool - revenue;
  } else {
    newNo = market.no_pool + shares;
    const price = market.yes_pool / total;
    const slippage = 1 - shares / total;
    revenue = Math.round(shares * price * slippage * 100) / 100;
    newYes = market.yes_pool - revenue;
  }

  const avgPriceCents = Math.round((revenue / shares) * 100);
  const avgPriceDollars = avgPriceCents / 100;

  const tradeId = uuid();
  d.prepare('UPDATE users SET balance = balance + ? WHERE id = ?').run(revenue, userId);
  d.prepare('UPDATE markets SET yes_pool = ?, no_pool = ?, volume = volume + ? WHERE id = ?')
    .run(Math.round(newYes * 100) / 100, Math.round(newNo * 100) / 100, revenue, marketId);

  const remaining = position.shares - shares;
  if (remaining <= 0.0001) {
    d.prepare('DELETE FROM positions WHERE id = ?').run(position.id);
  } else {
    d.prepare('UPDATE positions SET shares = ? WHERE id = ?').run(remaining, position.id);
  }

  d.prepare('INSERT INTO trades (id, user_id, market_id, outcome, shares, price, cost, action) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(tradeId, userId, marketId, outcome, shares, avgPriceCents, revenue, 'SELL');

  return { revenue, avgPrice: avgPriceCents };
}

// --- User queries ---

export function getUser(userId: string) {
  return getDb().prepare('SELECT * FROM users WHERE id = ?').get(userId) as any;
}

export function getUserPositions(userId: string) {
  const rows = getDb().prepare(`
    SELECT p.*, m.title as market_title, m.resolved, m.category,
      CASE WHEN p.outcome = 'YES' THEN m.yes_pool ELSE m.no_pool END as pool,
      m.yes_pool, m.no_pool, m.liquidity
    FROM positions p JOIN markets m ON p.market_id = m.id
    WHERE p.user_id = ? AND p.shares > 0
    ORDER BY p.shares * p.avg_price DESC
  `).all(userId) as any[];

  return rows.map((r) => {
    const total = r.yes_pool + r.no_pool;
    const currentPrice = r.outcome === 'YES'
      ? (total > 0 ? r.no_pool / total : 0.5)
      : (total > 0 ? r.yes_pool / total : 0.5);
    const currentValue = r.shares * currentPrice;
    const costBasis = r.shares * r.avg_price;
    return {
      ...r,
      currentPrice: Math.round(currentPrice * 10000) / 100,
      currentValue: Math.round(currentValue * 100) / 100,
      pnl: Math.round((currentValue - costBasis) * 100) / 100,
      pnlPercent: costBasis > 0 ? Math.round(((currentValue - costBasis) / costBasis) * 10000) / 100 : 0,
    };
  });
}

export function getUserTrades(userId: string, limit = 50) {
  return getDb().prepare(`
    SELECT t.*, m.title as market_title
    FROM trades t JOIN markets m ON t.market_id = m.id
    WHERE t.user_id = ?
    ORDER BY t.created_at DESC LIMIT ?
  `).all(userId, limit) as any[];
}

export function getCategories(): string[] {
  const rows = getDb().prepare('SELECT DISTINCT category FROM markets ORDER BY category').all() as any[];
  return rows.map((r: any) => r.category);
}

export { getDb, uuid };
