'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/components/UserContext';
import Link from 'next/link';

interface Position {
  id: string;
  market_id: string;
  market_title: string;
  outcome: 'YES' | 'NO';
  shares: number;
  avg_price: number;
  currentPrice: number;
  currentValue: number;
  pnl: number;
  pnlPercent: number;
  resolved: string | null;
}

interface Trade {
  id: string;
  market_title: string;
  market_id: string;
  outcome: 'YES' | 'NO';
  shares: number;
  price: number;
  cost: number;
  action: 'BUY' | 'SELL';
  created_at: string;
}

export default function PortfolioPage() {
  const { user } = useUser();
  const [positions, setPositions] = useState<Position[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [tab, setTab] = useState<'positions' | 'history'>('positions');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setLoading(false); return; }

    Promise.all([
      fetch(`/api/users/${user.id}/positions`).then(r => r.json()),
      fetch(`/api/users/${user.id}/trades`).then(r => r.json()),
    ]).then(([p, t]) => {
      setPositions(p);
      setTrades(t);
      setLoading(false);
    });
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-20 text-center">
        <div className="text-6xl mb-4">📊</div>
        <h2 className="text-xl font-semibold mb-2">Sign in to view portfolio</h2>
        <p className="text-[#8b8fa3]">Track your positions and trade history.</p>
      </div>
    );
  }

  const totalValue = positions.reduce((s, p) => s + p.currentValue, 0);
  const totalPnl = positions.reduce((s, p) => s + p.pnl, 0);
  const activePositions = positions.filter(p => !p.resolved);
  const resolvedPositions = positions.filter(p => p.resolved);

  return (
    <div className="mx-auto max-w-4xl px-6 py-8 animate-in">
      <h1 className="text-2xl font-bold mb-6">Portfolio</h1>

      {/* Summary card */}
      <div className="card p-6 mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <div className="text-xs text-[#5c6075] mb-1">Balance</div>
            <div className="text-xl font-bold">${user.balance.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-xs text-[#5c6075] mb-1">Portfolio Value</div>
            <div className="text-xl font-bold">${Math.round(totalValue).toLocaleString()}</div>
          </div>
          <div>
            <div className="text-xs text-[#5c6075] mb-1">Total P&L</div>
            <div className={`text-xl font-bold ${totalPnl >= 0 ? 'text-[#00d4a8]' : 'text-[#ef4444]'}`}>
              {totalPnl >= 0 ? '+' : ''}{Math.round(totalPnl).toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#5c6075] mb-1">Positions</div>
            <div className="text-xl font-bold">{activePositions.length}</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setTab('positions')}
          className={`tab ${tab === 'positions' ? 'active' : ''}`}
        >
          Positions ({activePositions.length})
        </button>
        <button
          onClick={() => setTab('history')}
          className={`tab ${tab === 'history' ? 'active' : ''}`}
        >
          Trade History
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-4 w-3/4 bg-[#242630] rounded mb-2" />
              <div className="h-3 w-1/2 bg-[#242630] rounded" />
            </div>
          ))}
        </div>
      ) : tab === 'positions' ? (
        <div className="space-y-3">
          {activePositions.length === 0 && resolvedPositions.length === 0 ? (
            <div className="card p-8 text-center">
              <p className="text-[#8b8fa3]">No positions yet.</p>
              <Link href="/" className="text-indigo-400 hover:text-indigo-300 text-sm mt-2 inline-block">
                Browse markets →
              </Link>
            </div>
          ) : (
            <>
              {activePositions.map(p => (
                <PositionRow key={p.id} position={p} />
              ))}
              {resolvedPositions.length > 0 && (
                <>
                  <h3 className="text-sm font-medium text-[#5c6075] pt-4 pb-2">Resolved</h3>
                  {resolvedPositions.map(p => (
                    <PositionRow key={p.id} position={p} />
                  ))}
                </>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {trades.length === 0 ? (
            <div className="card p-8 text-center">
              <p className="text-[#8b8fa3]">No trades yet.</p>
            </div>
          ) : (
            trades.map(t => (
              <div key={t.id} className="card p-4 flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <Link href={`/market/${t.market_id}`} className="text-sm font-medium hover:text-indigo-400 transition-colors truncate block">
                    {t.market_title}
                  </Link>
                  <div className="flex items-center gap-3 mt-1">
                    <span className={`badge ${t.action === 'BUY' ? 'badge-green' : 'badge-red'}`}>
                      {t.action} {t.outcome}
                    </span>
                    <span className="text-xs text-[#5c6075]">
                      {t.shares} shares @ {t.price}¢
                    </span>
                  </div>
                </div>
                <div className="text-right ml-4 shrink-0">
                  <div className="text-sm font-semibold">${t.cost.toFixed(2)}</div>
                  <div className="text-xs text-[#5c6075]">
                    {new Date(t.created_at).toLocaleDateString()}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function PositionRow({ position: p }: { position: Position }) {
  return (
    <Link href={`/market/${p.market_id}`} className="card p-4 block hover:border-[#4a4d5a] transition-colors">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h4 className="text-sm font-semibold truncate">{p.market_title}</h4>
          <div className="flex items-center gap-2 mt-2">
            <span className={`badge ${p.outcome === 'YES' ? 'badge-green' : 'badge-red'}`}>
              {p.outcome}
            </span>
            <span className="text-xs text-[#5c6075]">
              {p.shares} shares @ {Math.round(p.avg_price * 100)}¢
            </span>
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-sm font-semibold">${p.currentValue.toFixed(2)}</div>
          <div className={`text-xs font-medium ${p.pnl >= 0 ? 'text-[#00d4a8]' : 'text-[#ef4444]'}`}>
            {p.pnl >= 0 ? '+' : ''}{p.pnl.toFixed(2)} ({p.pnlPercent >= 0 ? '+' : ''}{p.pnlPercent}%)
          </div>
        </div>
      </div>
    </Link>
  );
}
