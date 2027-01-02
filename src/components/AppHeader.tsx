'use client';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Logo } from './Logo';
import { LanguagePicker } from './LanguagePicker';
import {
  Menu, X, ChevronDown, Sparkles, User, History, Bookmark,
  MessageSquare, Keyboard, BookOpen, FileText, HelpCircle,
  CreditCard, Settings, LogOut, LayoutDashboard, Shield, PenLine,
} from 'lucide-react';

const navLinks = [
  { to: '/dashboard', label: 'Compose', icon: <PenLine size={15} /> },
  { to: '/dashboard/history', label: 'History', icon: <History size={15} /> },
  { to: '/dashboard/saved', label: 'Saved', icon: <Bookmark size={15} /> },
  { to: '/dashboard/feedback', label: 'Feedback', icon: <MessageSquare size={15} /> },
];

const toolLinks = [
  { to: '/prompt', label: 'Prompt Maker', icon: <Sparkles size={15} /> },
  { to: '/keyboard', label: 'Keyboard beta', icon: <Keyboard size={15} /> },
  { to: '/examples', label: 'Examples', icon: <BookOpen size={15} /> },
  { to: '/articles', label: 'Articles', icon: <FileText size={15} /> },
  { to: '/support', label: 'Support', icon: <HelpCircle size={15} /> },
];

export function AppHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const [role, setRole] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [llmReady, setLlmReady] = useState<boolean | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  // Close menus on navigation / Escape so they never cover the new page.
  useEffect(() => { setMenuOpen(false); setProfileOpen(false); }, [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setMenuOpen(false); setProfileOpen(false); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const ac = new AbortController();
    fetch('/api/me', { signal: ac.signal })
      .then((r) => r.json())
      .then((d) => {
        if (d.user) {
          setRole(d.user.role);
          setEmail(d.user.email);
          setRemaining(d.remaining);
          setLlmReady(d.llmReady);
        }
      })
      .catch(() => {});
    return () => ac.abort();
  }, []);

  async function logout() {
    try { await fetch('/api/auth/logout', { method: 'POST' }); } catch { /* still leave */ }
    setMenuOpen(false);
    setProfileOpen(false);
    router.replace('/login');
    router.refresh();
  }

  const plus = role === 'premium' || role === 'admin' || role === 'basic';
  const isActive = (path: string) => pathname === path || (path !== '/dashboard' && pathname.startsWith(path + '/'));
  const displayName = email ? email.split('@')[0] : 'Profile';

  return (
    <>
      <motion.header
        initial={{ y: -60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="sticky top-0 z-50 border-b border-white/8 bg-[#0b0b12]/90 backdrop-blur-2xl"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-4 sm:py-3">
          {/* Logo */}
          <Link href="/dashboard" className="shrink-0">
            <Logo />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-1 md:flex">
            {navLinks.map((l) => (
              <Link
                key={l.to}
                href={l.to}
                aria-current={isActive(l.to) ? 'page' : undefined}
                className={`flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
                  isActive(l.to)
                    ? 'bg-[#7c5cff]/20 text-white shadow-[0_0_15px_-5px_rgba(124,92,255,0.6)]'
                    : 'text-white/65 hover:bg-white/8 hover:text-white'
                }`}
              >
                {l.icon}
                {l.label}
              </Link>
            ))}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-2">
            {llmReady !== null && (
              <span
                title={llmReady ? 'AI live' : 'Template mode'}
                className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${
                  llmReady ? 'bg-emerald-400 shadow-[0_0_8px_2px_rgba(52,211,153,0.6)]' : 'bg-[#4aa8ff]/80'
                }`}
              />
            )}
            {remaining !== null && (
              <span className="chip hidden shrink-0 min-[400px]:inline-flex">{remaining} left</span>
            )}
            <Link
              href="/dashboard/upgrade"
              className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#e9c46a]/40 bg-[#e9c46a]/10 px-3.5 py-1.5 text-xs font-bold text-[#e9c46a] transition-all hover:bg-[#e9c46a]/20"
            >
              <Sparkles size={12} />
              {plus ? 'Plus' : 'Upgrade'}
            </Link>

            {/* Profile dropdown */}
            <div className="relative hidden md:block">
              <button
                type="button"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white/80 transition-all hover:border-white/20 hover:bg-white/10"
              >
                <div className="grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br from-[#7c5cff] to-[#4aa8ff]">
                  <User size={12} className="text-white" />
                </div>
                <span className="max-w-[120px] truncate text-xs">{displayName}</span>
                <ChevronDown size={12} className={`transition-transform duration-200 ${profileOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.96 }}
                    transition={{ duration: 0.18 }}
                    className="absolute right-0 top-full mt-2 w-60 overflow-hidden rounded-2xl border border-white/12 bg-[#0e0e18] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] backdrop-blur-2xl"
                    onMouseLeave={() => setProfileOpen(false)}
                  >
                    <div className="border-b border-white/8 px-4 py-3">
                      <p className="truncate text-xs font-semibold text-white/90" title={email || 'Profile'}>{email || 'Profile'}</p>
                      {role && (
                        <span className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          role === 'premium' || role === 'admin' ? 'badge-gold' : 'badge-plus'
                        }`}>
                          {role === 'premium' || role === 'admin' ? '⭐ Premium' : '✦ Free'}
                        </span>
                      )}
                    </div>
                    <div className="space-y-0.5 p-1.5">
                      {[
                        { to: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={14} /> },
                        { to: '/dashboard/upgrade', label: 'Upgrade Plan', icon: <CreditCard size={14} /> },
                        { to: '/dashboard/settings', label: 'Settings', icon: <Settings size={14} /> },
                        ...(role === 'admin'
                          ? [{ to: '/admin', label: 'Admin panel', icon: <Shield size={14} /> }]
                          : []),
                      ].map((item) => (
                        <Link
                          key={item.to}
                          href={item.to}
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-white/75 transition-colors hover:bg-white/8 hover:text-white"
                        >
                          <span className="text-[#a78bfa]">{item.icon}</span>
                          {item.label}
                        </Link>
                      ))}
                      <div className="px-3 py-1.5">
                        <LanguagePicker />
                      </div>
                      <div className="my-1 divider" />
                      <button
                        onClick={logout}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-red-400/80 transition-colors hover:bg-red-500/10 hover:text-red-400"
                      >
                        <LogOut size={14} />
                        Sign out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-controls="app-mobile-nav"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              className="grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-white/5 text-white/80 transition-all hover:bg-white/12 md:hidden"
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </motion.header>

      {/* Mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            id="app-mobile-nav" className="fixed inset-x-0 top-[61px] z-40 max-h-[calc(100dvh-61px)] overflow-y-auto border-b border-white/8 bg-[#0b0b12]/97 backdrop-blur-2xl md:hidden"
          >
            <div className="mx-auto max-w-7xl space-y-4 px-4 py-4">
              {/* User info */}
              <div className="flex items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-[#7c5cff] to-[#4aa8ff]">
                  <User size={16} className="text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">{email || 'Profile'}</p>
                  <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase ${
                    role === 'premium' || role === 'admin' ? 'text-[#e9c46a]' : 'text-[#9fd0ff]'
                  }`}>
                    {role === 'premium' || role === 'admin' ? '⭐ Premium' : '✦ Free plan'}
                  </span>
                </div>
                <button onClick={logout} className="btn-ghost rounded-full px-3 py-2 text-xs">
                  <LogOut size={14} /> Log out
                </button>
              </div>

              {/* Nav sections */}
              <div className="grid grid-cols-2 gap-2">
                {[...navLinks, ...toolLinks].map((l) => (
                  <Link
                    key={l.to}
                    href={l.to}
                    aria-current={isActive(l.to) ? 'page' : undefined}
                    onClick={() => setMenuOpen(false)}
                    className={`flex min-h-[48px] items-center gap-2 rounded-xl p-3 text-sm font-medium transition-colors ${
                      isActive(l.to)
                        ? 'bg-[#7c5cff]/20 text-white'
                        : 'border border-white/8 bg-white/[0.03] text-white/70 hover:bg-white/8 hover:text-white'
                    }`}
                  >
                    <span className="text-[#a78bfa]">{l.icon}</span>
                    {l.label}
                  </Link>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/dashboard/upgrade"
                  onClick={() => setMenuOpen(false)}
                  className="btn btn-gold flex-1 rounded-full py-2.5 text-sm"
                >
                  <Sparkles size={14} /> {plus ? 'Plus' : 'Upgrade'}
                </Link>
                <Link
                  href="/dashboard/settings"
                  onClick={() => setMenuOpen(false)}
                  className="btn btn-ghost flex-1 rounded-full py-2.5 text-sm"
                >
                  <Settings size={14} /> Settings
                </Link>
                <div className="w-full rounded-2xl border border-white/8 bg-white/[0.03] px-3 py-2">
                  <LanguagePicker />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
