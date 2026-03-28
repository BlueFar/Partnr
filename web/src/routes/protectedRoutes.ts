// Define routes that require authentication
export const PROTECTED_ROUTES = [
  '/dashboard',
  '/profile',
  '/messages',
  '/settings',
  '/admin',
] as const;

// Define public routes that don't require authentication
export const PUBLIC_ROUTES = [
  '/',
  '/auth/login',
  '/auth/register',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
] as const;

// Define routes that should redirect authenticated users away (like login/register)
export const AUTH_REDIRECT_ROUTES = [
  '/auth/login',
  '/auth/register',
] as const;

export type ProtectedRoute = typeof PROTECTED_ROUTES[number];
export type PublicRoute = typeof PUBLIC_ROUTES[number];
export type AuthRedirectRoute = typeof AUTH_REDIRECT_ROUTES[number];

// Helper function to check if a route is protected
export const isProtectedRoute = (pathname: string): boolean => {
  return PROTECTED_ROUTES.some(route => pathname.startsWith(route));
};

// Helper function to check if a route is public
export const isPublicRoute = (pathname: string): boolean => {
  return PUBLIC_ROUTES.includes(pathname as PublicRoute);
};

// Helper function to check if authenticated users should be redirected away
export const shouldRedirectAuthenticated = (pathname: string): boolean => {
  return AUTH_REDIRECT_ROUTES.includes(pathname as AuthRedirectRoute);
};