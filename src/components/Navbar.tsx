'use client';

import Link from 'next/link';
import { useUser } from '@/components/UserContext';

export function Navbar() {
  const { user, login, logout } = useUser();

  return (
    <nav className="sticky top-0 z-50 border-b border-[#2d303a] bg-[#0f1117]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
              <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <span className="text-lg font-bold tracking-tight">Predict</span>
          </Link>
          <div className="hidden items-center gap-1 md:flex">
            <Link href="/" className="rounded-lg px-3 py-2 text-sm font-medium text-[#8b8fa3] transition-colors hover:text-white">Markets</Link>
            <Link href="/portfolio" className="rounded-lg px-3 py-2 text-sm font-medium text-[#8b8fa3] transition-colors hover:text-white">Portfolio</Link>
            <Link href="/admin" className="rounded-lg px-3 py-2 text-sm font-medium text-[#8b8fa3] transition-colors hover:text-white">Admin</Link>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {!user ? (
            <button onClick={login} className="btn btn-primary text-sm">Sign In</button>
          ) : (
            <>
              <div className="text-right">
                <div className="text-sm font-medium">{user.username}</div>
                <div className="text-xs text-[#5c6075]">${user.balance.toLocaleString()}</div>
              </div>
              <button onClick={logout} className="btn btn-ghost text-sm px-3 py-1.5">Sign Out</button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
