'use client';

import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { ReactNode } from 'react';

interface AppRoutesProps {
  children: ReactNode;
}

export const AppRoutes = ({ children }: AppRoutesProps) => {
  const pathname = usePathname();
  const { isAuthenticated, loading } = useAuth();

  // Show loading spinner while checking authentication
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Protected routes that require authentication
  const protectedRoutes = ['/dashboard', '/profile', '/messages'];
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));

  // Redirect to login if trying to access protected route without authentication
  if (isProtectedRoute && !isAuthenticated) {
    // In Next.js App Router, we'd use redirect() from 'next/navigation'
    // For now, we'll just render a login prompt
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Authentication Required</h1>
          <p>Please log in to access this page.</p>
        </div>
      </div>
    );
  }

  // Render the page content
  return <>{children}</>;
};