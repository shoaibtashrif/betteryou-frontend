'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAppContext } from '@/context/AppContext';
import Sidebar from '@/components/Sidebar';
import OutboundCalls from '@/components/OutboundCalls';
import V3CommandSearch from '@/components/V3CommandSearch';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { authUser } = useAppContext();
  const isMarketingPage = pathname === '/';
  const isPublicAuthPage = ['/login', '/register', '/forgot-password'].includes(pathname);
  const isOnboardingPage = pathname === '/onboarding';
  const isAdminPage = pathname.startsWith('/admin');

  useEffect(() => {
    if (!authUser && !isPublicAuthPage && !isMarketingPage) router.replace('/login');
    if (authUser && !authUser.onboardingCompleted && !isOnboardingPage) {
      router.replace('/onboarding');
    }
    if (authUser && authUser.onboardingCompleted && (isPublicAuthPage || isOnboardingPage)) {
      router.replace(authUser.role === 'admin' ? '/admin' : '/coach');
    }
    if (authUser && isAdminPage && authUser.role !== 'admin') router.replace('/coach');
  }, [authUser, isAdminPage, isMarketingPage, isOnboardingPage, isPublicAuthPage, router]);

  if (isMarketingPage) return <>{children}</>;

  if (isPublicAuthPage || isOnboardingPage) {
    return <main className="auth-main">{children}</main>;
  }
  if (!authUser || (isAdminPage && authUser.role !== 'admin')) return null;

  return (
    <div className="app-layout">
      <Sidebar />
      <OutboundCalls incoming />
      <V3CommandSearch />
      <main className="main-content">{children}</main>
    </div>
  );
}
