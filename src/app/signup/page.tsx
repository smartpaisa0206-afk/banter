import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/AuthForm';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function Signup({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  // Real session verification (middleware only sees cookie presence).
  // Valid session -> skip the form; invalid/expired cookie -> show the form
  // instead of looping between /login and /dashboard.
  const user = await getCurrentUser();
  if (user) {
    const { next } = await searchParams;
    const dest = next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';
    redirect(dest);
  }
  return (
    <Suspense>
      <AuthForm mode="signup" />
    </Suspense>
  );
}
