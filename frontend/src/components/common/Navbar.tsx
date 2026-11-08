'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CreditCard } from 'lucide-react';

function NavbarContent() {
  const pathname = usePathname();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
      {/* Brand Logo */}
      <Link href="/dashboard" className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
          <CreditCard className="w-5 h-5" />
        </div>
        <div>
          <span className="font-bold text-base text-zinc-900 tracking-tight">
            Payment Gateway
          </span>
        </div>
      </Link>

      {/* Navigation Links */}
      <nav className="flex items-center gap-1">
        <Link
          href="/dashboard"
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            pathname === '/dashboard'
              ? 'bg-zinc-100 text-zinc-900 font-semibold'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50'
          }`}
        >
          Dashboard
        </Link>
      </nav>

      {/* System Status */}
      <div className="flex items-center gap-2 text-xs text-zinc-600 font-medium">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <span className="hidden sm:inline">Hệ thống trực tuyến</span>
      </div>
    </div>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-200/80 bg-white/90 backdrop-blur-md">
      <Suspense fallback={<div className="h-16 max-w-6xl mx-auto px-4" />}>
        <NavbarContent />
      </Suspense>
    </header>
  );
}
