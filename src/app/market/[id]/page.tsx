'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { useUser } from '@/components/UserContext';
import type { Market } from '@/lib/db';

export default function MarketPage() {
  const params = useParams();
  const { user, refreshUser } = useUser();
  const [market, setMarket] = useState<Market | null>(null);
  const [loading, setLoading] = useState(true);

  // Trade form state
  const [side, setSide] = useState<'YES' | 'NO'>('YES');
  const [action, setAction] = useState<'BUY' | 'SELL'>('BUY');
  const [amount, setAmount] = useState('');
  const [tradeLoading, setTradeLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchMarket = useCallback(() => {
    fetch(`/api/markets/${params.id}`)
      .then(r => r.json())
      .then(data => { setMarket(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [params.id]);

  useEffect(() => { fetchMarket(); }, [fetchMarket]);

  const handleTrade = async () => {
    if (!user) return setError('Sign in to trade');
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return setError('Enter a valid amount');

    setTradeLoading(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch(`/api/markets/${params.id}/trade`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          outcome: side,
          amount: amt,
          action,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Trade failed');

      setSuccess(
        action === 'BUY'
          ? `Bought ${data.shares} ${side} shares at ${data.avgPrice}¢ each (cost: $${data.cost})`
          : `Sold ${amt} ${side} shares at ${data.avgPrice}¢ each (revenue: $${data.revenue})`
      );
      setAmount('');
      fetchMarket();
      refreshUser();
    } catch (e: any) {
      setError(e.message);
    }
    setTradeLoading(false);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-8">
        <div className="card p-8 animate-pulse space-y-4">
          <div className="h-6 w-24 bg-[#242630] rounded" />
          <div className="h-8 w-3/4 bg-[#242630] rounded" />
          <div className="h-4 w-1/2 bg-[#242630] rounded" />
        </div>
      </div>
    );
  }

  if (!market) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-20 text-center">
        <h2 className="text-xl font-semibold mb-2">Market not found</h2>
        <p className="text-[#8b8fa3]">This market doesn&apos;t exist or has been removed.</p>
      </div>
    );
  }

  const yesPrice = market.yes_price;
  const noPrice = market.no_price;
  const isResolved = !!market.resolved;

  return (
    <div className="mx-auto max-w-4xl px-6 py-8 animate-in">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-[#5c6075] mb-6">
        <a href="/" className="hover:text-white transition-colors">Markets</a>
        <span>/</span>
        <span className="capitalize">{market.category}</span>
      </div>

      {/* Market header */}
      <div className="card p-6 mb-6">
        <div className="flex items-start gap-3 mb-2">
          <span className="badge badge-accent capitalize">{market.category}</span>
          {isResolved && (
            <span className={`badge ${market.resolved === 'YES' ? 'badge-green' : 'badge-red'}`}>
              Resolved {market.resolved}
            </span>
          )}
        </div>
        <h1 className="text-2xl font-bold mb-4">{market.title}</h1>
        <p className="text-sm text-[#8b8fa3] leading-relaxed">{market.description}</p>
        <div className="flex items-center gap-6 mt-4 pt-4 border-t border-[#2d303a] text-sm">
          <div>
            <span className="text-[#5c6075]">Volume </span>
            <span className="font-semibold text-white">${(market.volume / 1_000).toFixed(0)}K</span>
          </div>
          <div>
            <span className="text-[#5c6075]">Liquidity </span>
            <span className="font-semibold text-white">${(market.liquidity / 1_000).toFixed(0)}K</span>
          </div>
        </div>
      </div>

      {/* Price bars */}
      {!isResolved && (
        <div className="card p-6 mb-6">
          <div className="flex gap-4 mb-4">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-[#8b8fa3]">YES</span>
                <span className="text-2xl font-bold text-[#00d4a8]">{yesPrice}¢</span>
              </div>
              <div className="h-3 rounded-full bg-[#1a1c23] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#00d4a8] transition-all duration-700 ease-out"
                  style={{ width: `${yesPrice}%` }}
                />
              </div>
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-[#8b8fa3]">NO</span>
                <span className="text-2xl font-bold text-[#ef4444]">{noPrice}¢</span>
              </div>
              <div className="h-3 rounded-full bg-[#1a1c23] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#ef4444] transition-all duration-700 ease-out"
                  style={{ width: `${noPrice}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Trade panel */}
      {!isResolved && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-5">Trade</h2>

          {/* Side selector */}
          <div className="flex gap-3 mb-5">
            <button
              onClick={() => setSide('YES')}
              className={`flex-1 py-3 rounded-lg font-semibold text-sm transition-all ${
                side === 'YES'
                  ? 'bg-[#00d4a8]/10 border-2 border-[#00d4a8] text-[#00d4a8]'
                  : 'bg-[#242630] border-2 border-transparent text-[#8b8fa3] hover:text-white'
              }`}
            >
              YES {yesPrice}¢
            </button>
            <button
              onClick={() => setSide('NO')}
              className={`flex-1 py-3 rounded-lg font-semibold text-sm transition-all ${
                side === 'NO'
                  ? 'bg-[#ef4444]/10 border-2 border-[#ef4444] text-[#ef4444]'
                  : 'bg-[#242630] border-2 border-transparent text-[#8b8fa3] hover:text-white'
              }`}
            >
              NO {noPrice}¢
            </button>
          </div>

          {/* Buy/Sell tabs */}
          <div className="flex bg-[#242630] rounded-lg p-1 mb-5">
            <button
              onClick={() => { setAction('BUY'); setAmount(''); setError(''); setSuccess(''); }}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${
                action === 'BUY' ? 'bg-[#1a1c23] text-white' : 'text-[#8b8fa3] hover:text-white'
              }`}
            >
              Buy
            </button>
            <button
              onClick={() => { setAction('SELL'); setAmount(''); setError(''); setSuccess(''); }}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${
                action === 'SELL' ? 'bg-[#1a1c23] text-white' : 'text-[#8b8fa3] hover:text-white'
              }`}
            >
              Sell
            </button>
          </div>

          {/* Amount input */}
          <div className="mb-1">
            <label className="text-xs text-[#5c6075] font-medium mb-1.5 block">
              {action === 'BUY' ? 'Shares to buy' : 'Shares to sell'}
            </label>
            <div className="relative">
              <input
                type="number"
                min="0"
                step="1"
                value={amount}
                onChange={e => { setAmount(e.target.value); setError(''); setSuccess(''); }}
                placeholder="0"
                className="input pr-16 text-lg font-semibold"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#8b8fa3]">
                {side} shares
              </span>
            </div>
          </div>

          {/* Estimated price */}
          {amount && parseFloat(amount) > 0 && (
            <div className="flex justify-between py-3 text-sm">
              <span className="text-[#5c6075]">Est. price per share</span>
              <span className="font-semibold">{side === 'YES' ? yesPrice : noPrice}¢</span>
            </div>
          )}

          {/* Error / Success */}
          {error && (
            <div className="mt-3 p-3 rounded-lg bg-[#ef4444]/10 border border-[#ef4444]/20 text-sm text-[#ef4444]">
              {error}
            </div>
          )}
          {success && (
            <div className="mt-3 p-3 rounded-lg bg-[#00d4a8]/10 border border-[#00d4a8]/20 text-sm text-[#00d4a8]">
              {success}
            </div>
          )}

          {/* Submit */}
          <button
            onClick={handleTrade}
            disabled={!user || !amount || parseFloat(amount) <= 0 || tradeLoading}
            className={`w-full mt-4 py-3 rounded-lg font-semibold text-sm transition-all ${
              action === 'BUY'
                ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                : 'bg-[#ef4444] hover:bg-[#f05a5a] text-white'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {!user
              ? 'Sign in to trade'
              : tradeLoading
                ? 'Processing...'
                : action === 'BUY'
                  ? `Buy ${side} · ${yesPrice}¢`
                  : `Sell ${side} · ${yesPrice}¢`}
          </button>
        </div>
      )}

      {/* Resolved state */}
      {isResolved && (
        <div className={`card p-8 text-center ${market.resolved === 'YES' ? 'border-[#00d4a8]/30' : 'border-[#ef4444]/30'}`}>
          <div className={`text-4xl mb-3 ${market.resolved === 'YES' ? 'text-[#00d4a8]' : 'text-[#ef4444]'}`}>
            {market.resolved === 'YES' ? '✓' : '✗'}
          </div>
          <h3 className="text-xl font-bold mb-2">
            Resolved <span className={market.resolved === 'YES' ? 'text-[#00d4a8]' : 'text-[#ef4444]'}>{market.resolved}</span>
          </h3>
          <p className="text-sm text-[#8b8fa3]">Winning positions have been paid out at $1.00 per share.</p>
        </div>
      )}
    </div>
  );
}
