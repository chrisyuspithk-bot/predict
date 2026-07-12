'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/components/UserContext';
import type { Market } from '@/lib/db';

export default function AdminPage() {
  const { user } = useUser();
  const [markets, setMarkets] = useState<Market[]>([]);
  const [loading, setLoading] = useState(true);

  // Create form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('general');
  const [liquidity, setLiquidity] = useState('1000');
  const [createError, setCreateError] = useState('');
  const [createSuccess, setCreateSuccess] = useState('');

  const fetchMarkets = () => {
    fetch('/api/markets')
      .then(r => r.json())
      .then(data => { setMarkets(data); setLoading(false); });
  };

  useEffect(() => { fetchMarkets(); }, []);

  const handleCreate = async () => {
    if (!user) return setCreateError('Sign in first');
    if (!title.trim()) return setCreateError('Title is required');

    try {
      const res = await fetch('/api/markets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category,
          liquidity: parseFloat(liquidity) || 1000,
          userId: user.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed');

      setCreateSuccess(`Market "${data.title}" created!`);
      setTitle('');
      setDescription('');
      setCategory('general');
      setLiquidity('1000');
      setCreateError('');
      fetchMarkets();
    } catch (e: any) {
      setCreateError(e.message);
      setCreateSuccess('');
    }
  };

  const handleResolve = async (marketId: string, outcome: 'YES' | 'NO') => {
    if (!confirm(`Resolve this market as ${outcome}? This cannot be undone.`)) return;

    try {
      const res = await fetch(`/api/markets/${marketId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'resolve', outcome }),
      });
      if (!res.ok) throw new Error('Failed to resolve');
      fetchMarkets();
    } catch (e: any) {
      alert(e.message);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-20 text-center">
        <h2 className="text-xl font-semibold mb-2">Sign in to access admin</h2>
        <p className="text-[#8b8fa3]">Create and manage prediction markets.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-8 animate-in">
      <h1 className="text-2xl font-bold mb-6">Admin</h1>

      {/* Create market */}
      <div className="card p-6 mb-8">
        <h2 className="text-lg font-semibold mb-4">Create Market</h2>
        <div className="space-y-4">
          <div>
            <label className="text-xs text-[#5c6075] font-medium mb-1.5 block">Title</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Will Bitcoin reach $100K?"
              className="input"
            />
          </div>
          <div>
            <label className="text-xs text-[#5c6075] font-medium mb-1.5 block">Description</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Resolution criteria..."
              rows={3}
              className="input resize-none"
            />
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="text-xs text-[#5c6075] font-medium mb-1.5 block">Category</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="input"
              >
                <option value="general">General</option>
                <option value="crypto">Crypto</option>
                <option value="politics">Politics</option>
                <option value="tech">Tech</option>
                <option value="sports">Sports</option>
                <option value="entertainment">Entertainment</option>
                <option value="economics">Economics</option>
                <option value="science">Science</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="text-xs text-[#5c6075] font-medium mb-1.5 block">Liquidity ($)</label>
              <input
                type="number"
                value={liquidity}
                onChange={e => setLiquidity(e.target.value)}
                className="input"
              />
            </div>
          </div>

          {createError && (
            <div className="p-3 rounded-lg bg-[#ef4444]/10 border border-[#ef4444]/20 text-sm text-[#ef4444]">
              {createError}
            </div>
          )}
          {createSuccess && (
            <div className="p-3 rounded-lg bg-[#00d4a8]/10 border border-[#00d4a8]/20 text-sm text-[#00d4a8]">
              {createSuccess}
            </div>
          )}

          <button onClick={handleCreate} className="btn btn-primary w-full">
            Create Market
          </button>
        </div>
      </div>

      {/* Manage markets */}
      <h2 className="text-lg font-semibold mb-4">Manage Markets ({markets.length})</h2>
      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-4 w-3/4 bg-[#242630] rounded" />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {markets.map(m => (
            <div key={m.id} className="card p-4 flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium truncate">{m.title}</div>
                <div className="flex items-center gap-3 mt-1">
                  <span className="badge badge-accent capitalize">{m.category}</span>
                  {m.resolved ? (
                    <span className={`badge ${m.resolved === 'YES' ? 'badge-green' : 'badge-red'}`}>
                      Resolved {m.resolved}
                    </span>
                  ) : (
                    <span className="text-xs text-[#5c6075]">
                      YES {m.yes_price}¢ / NO {m.no_price}¢
                    </span>
                  )}
                </div>
              </div>
              {!m.resolved && (
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => handleResolve(m.id, 'YES')}
                    className="btn btn-green text-xs px-3 py-1.5"
                  >
                    Resolve YES
                  </button>
                  <button
                    onClick={() => handleResolve(m.id, 'NO')}
                    className="btn btn-red text-xs px-3 py-1.5"
                  >
                    Resolve NO
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
