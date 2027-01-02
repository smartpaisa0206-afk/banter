import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import Link from 'next/link';
import { Logo } from '@/components/Logo';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=%2Fadmin');
  if (user.role !== 'admin') redirect('/dashboard');
  return (
    <div className="min-h-dvh">
      <header className="border-b border-white/10 px-5 py-4">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <Link href="/dashboard">
            <Logo />
          </Link>
          <nav aria-label="Admin" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <Link href="/admin" className="text-white/60 hover:text-white">Admin</Link>
            <Link href="/admin/security" className="text-white/60 hover:text-white">Security</Link>
            <Link href="/dashboard" className="text-white/60 hover:text-white">Back to app</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-5">{children}</main>
    </div>
  );
}
