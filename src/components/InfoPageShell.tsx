'use client';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Logo } from '@/components/Logo';
import { Footer } from '@/components/Footer';
import { ArrowLeft, Sparkles, Menu, X } from 'lucide-react';
import { ReactNode, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

const navLinks = [
  { to: '/prompt', label: 'Prompt Maker' },
  { to: '/keyboard', label: 'Keyboard' },
  { to: '/examples', label: 'Examples' },
  { to: '/methods', label: 'How it works' },
  { to: '/articles', label: 'Articles' },
  { to: '/privacy', label: 'Privacy' },
  { to: '/support', label: 'Support' },
];

export function InfoPageShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => { setMenuOpen(false); }, [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div className="premium-shell flex min-h-dvh flex-col">
      {/* Header */}
      <motion.header
        initial={{ y: -60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="sticky top-0 z-50 border-b border-white/8 bg-[#0b0b12]/90 backdrop-blur-2xl"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-5 sm:py-3.5">
          <Link href="/">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-5 text-sm text-white/65 md:flex">
            {navLinks.map((l) => (
              <Link
                key={l.to}
                href={l.to}
                aria-current={pathname === l.to ? 'page' : undefined}
                className={`relative transition-colors group ${pathname === l.to ? 'text-white' : 'hover:text-white'}`}
              >
                {l.label}
                <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-[#7c5cff] transition-all duration-300 group-hover:w-full" />
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/dashboard" className="btn btn-plus rounded-full px-4 py-2.5 text-sm">
              <Sparkles size={14} />
              Open Banter
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-controls="info-mobile-nav"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              className="grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-white/5 text-white/85 md:hidden"
            >
              {menuOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav id="info-mobile-nav" aria-label="Site" className="border-t border-white/8 px-4 py-3 md:hidden">
            <div className="mx-auto grid max-w-6xl grid-cols-2 gap-2">
              {navLinks.map((l) => (
                <Link
                  key={l.to}
                  href={l.to}
                  aria-current={pathname === l.to ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center rounded-xl px-3 py-2.5 text-sm font-medium ${
                    pathname === l.to ? 'bg-[#7c5cff]/20 text-white' : 'border border-white/8 bg-white/[0.03] text-white/75'
                  }`}
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </nav>
        )}
      </motion.header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-5 sm:py-12">
        {/* Back link */}
        <motion.div
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-white transition-colors"
          >
            <ArrowLeft size={14} /> Back to home
          </Link>
        </motion.div>

        {/* Hero card */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="aurora-card mb-8 p-5 sm:mb-10 sm:p-12"
        >
          <p className="kicker">{eyebrow}</p>
          <h1 className="mt-4 break-words text-3xl font-black leading-tight tracking-[-0.045em] text-white sm:text-5xl md:text-6xl">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted sm:mt-5 sm:text-lg">{description}</p>
        </motion.div>

        {/* Content */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="space-y-5"
        >
          {children}
        </motion.div>
      </main>

      <Footer />
    </div>
  );
}
