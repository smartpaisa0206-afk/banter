'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PenLine, History, Bookmark, Sparkles, Settings } from 'lucide-react';

const items = [
  { to: '/dashboard', label: 'Compose', icon: PenLine },
  { to: '/dashboard/history', label: 'History', icon: History },
  { to: '/prompt', label: 'Prompt', icon: Sparkles },
  { to: '/dashboard/saved', label: 'Saved', icon: Bookmark },
  { to: '/dashboard/settings', label: 'Settings', icon: Settings },
];

// One-hand mobile navigation for the signed-in app. Hidden on md+ where the
// header nav is used. Content gets matching bottom padding in (app)/layout.
export function MobileBottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="App"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0b0b12]/95 backdrop-blur-2xl md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {items.map(({ to, label, icon: Icon }) => {
          const active = pathname === to;
          return (
            <Link
              key={to}
              href={to}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium ${
                active ? 'text-white' : 'text-white/55'
              }`}
            >
              <Icon size={19} className={active ? 'text-[#a78bfa]' : undefined} />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
