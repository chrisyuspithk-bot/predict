'use client';

import Link from 'next/link';
import { Market } from '@/lib/db';

function formatVolume(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n}`;
}

export function MarketCard({ market }: { market: Market }) {
  const yesPct = market.yes_price;
  const noPct = market.no_price;
  const resolved = market.resolved;

  return (
    <Link href={`/market/${market.id}`} className="card p-5 block group animate-in">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <span className="badge badge-accent mb-2">{market.category}</span>
          <h3 className="text-[15px] font-semibold leading-snug text-white group-hover:text-indigo-400 transition-colors">
            {market.title}
          </h3>
        </div>
        {resolved && (
          <span className={`badge ${resolved === 'YES' ? 'badge-green' : 'badge-red'} shrink-0`}>
            Resolved {resolved}
          </span>
        )}
      </div>

      {!resolved ? (
        <div className="flex gap-3 mt-4">
          <div className="flex-1 rounded-lg bg-[#242630] p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-[#5c6075]">YES</span>
              <span className="price-up text-lg font-bold">{yesPct}¢</span>
            </div>
            <div className="h-1.5 rounded-full bg-[#1a1c23] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#00d4a8] transition-all duration-500"
                style={{ width: `${yesPct}%` }}
              />
            </div>
          </div>
          <div className="flex-1 rounded-lg bg-[#242630] p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-[#5c6075]">NO</span>
              <span className="price-down text-lg font-bold">{noPct}¢</span>
            </div>
            <div className="h-1.5 rounded-full bg-[#1a1c23] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#ef4444] transition-all duration-500"
                style={{ width: `${noPct}%` }}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-3 text-sm text-[#5c6075]">
          Resolved {resolved} — payouts settled
        </div>
      )}

      <div className="flex items-center gap-4 mt-3 pt-3 border-t border-[#2d303a]">
        <span className="text-xs text-[#5c6075]">
          <span className="text-[#8b8fa3] font-medium">{formatVolume(market.volume)}</span> vol
        </span>
        {!resolved && (
          <span className="text-xs text-[#5c6075]">
            <span className="text-[#8b8fa3] font-medium">{formatVolume(market.liquidity)}</span> liquidity
          </span>
        )}
      </div>
    </Link>
  );
}
