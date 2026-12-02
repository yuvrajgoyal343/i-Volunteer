// routeLoaders.js — Shared lazy page loaders and route path normalization
export const pageLoaders = {
  '/': () => import('../pages/HomePage'),
  '/donate': () => import('../pages/DonatePage'),
  '/volunteer': () => import('../pages/VolunteerPage'),
  '/organisations': () => import('../pages/OrganisationsPage'),
  '/about': () => import('../pages/AboutPage'),
  '/profile': () => import('../pages/ProfilePage'),
  '/login': () => import('../pages/LoginPage'),
  '/signup': () => import('../pages/SignupPage'),
  '/404': () => import('../pages/NotFoundPage')
};

export function normalizeRoutePath(pathname) {
  if (!pathname || pathname === '/home' || pathname === '/index.html') {
    return '/';
  }
  const stripped = pathname.replace(/\.html$/, '').replace(/\/+$/, '');
  return stripped || '/';
}

export function isAuthRoutePath(pathname) {
  const normalized = normalizeRoutePath(pathname);
  return normalized === '/login' || normalized === '/signup';
}

export function preloadRoute(pathname) {
  const normalized = normalizeRoutePath(pathname);
  const loader = pageLoaders[normalized] || pageLoaders['/404'];
  if (loader) {
    loader().catch(() => {});
  }
}
