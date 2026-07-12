'use client';

import { useState, useEffect } from 'react';
import { MarketCard } from '@/components/MarketCard';
import type { Market } from '@/lib/db';

export default function HomePage() {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/categories')
      .then(r => r.json())
      .then(setCategories);
  }, []);

  useEffect(() => {
    setLoading(true);
    const url = activeCategory === 'all'
      ? '/api/markets'
      : `/api/markets?category=${activeCategory}`;
    fetch(url)
      .then(r => r.json())
      .then(data => { setMarkets(data); setLoading(false); });
  }, [activeCategory]);

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      {/* Hero */}
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight mb-2">Prediction Markets</h1>
        <p className="text-[#8b8fa3]">Trade on the outcome of real-world events. Buy YES or NO shares.</p>
      </div>

      {/* Category tabs */}
      <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2">
        <button
          onClick={() => setActiveCategory('all')}
          className={`tab shrink-0 ${activeCategory === 'all' ? 'active' : ''}`}
        >
          All Markets
        </button>
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`tab shrink-0 capitalize ${activeCategory === cat ? 'active' : ''}`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Stats bar */}
      <div className="flex items-center gap-6 mb-6 text-sm">
        <span className="text-[#5c6075]">
          <span className="text-white font-semibold">{markets.length}</span> markets
        </span>
        <span className="text-[#5c6075]">
          Total volume{' '}
          <span className="text-white font-semibold">
            ${(markets.reduce((s, m) => s + m.volume, 0) / 1_000_000).toFixed(1)}M
          </span>
        </span>
      </div>

      {/* Market grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-4 w-16 bg-[#242630] rounded mb-3" />
              <div className="h-5 w-full bg-[#242630] rounded mb-2" />
              <div className="h-5 w-3/4 bg-[#242630] rounded mb-4" />
              <div className="flex gap-3">
                <div className="flex-1 h-16 bg-[#242630] rounded-lg" />
                <div className="flex-1 h-16 bg-[#242630] rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {markets.map(m => (
            <MarketCard key={m.id} market={m} />
          ))}
        </div>
      )}
    </div>
  );
}
