import { lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, ThemeProvider, useAuth } from './context';
import { DashboardLayout, PageTransition, ProtectedRoute } from './components';
import { isAuthRoutePath, normalizeRoutePath, pageLoaders } from './components/routeLoaders';

// Route-level code splitting: each page loads only when navigated to
const HomePage          = lazy(pageLoaders['/']);
const LoginPage         = lazy(pageLoaders['/login']);
const SignupPage        = lazy(pageLoaders['/signup']);
const ProfilePage       = lazy(pageLoaders['/profile']);
const DonatePage        = lazy(pageLoaders['/donate']);
const VolunteerPage     = lazy(pageLoaders['/volunteer']);
const OrganisationsPage = lazy(pageLoaders['/organisations']);
const AboutPage         = lazy(pageLoaders['/about']);
const NotFoundPage      = lazy(pageLoaders['/404']);

// Redirect users who are already logged-in away from Login and Signup pages
function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/profile" replace />;
  return children;
}

function AppRoutes() {
  const location = useLocation();
  const isAuthRoute = isAuthRoutePath(location.pathname);
  const outerKey = isAuthRoute ? normalizeRoutePath(location.pathname) : 'dashboard';

  return (
    <PageTransition routeKey={outerKey} fullHeight={isAuthRoute}>
      <Routes location={location}>
        {/* Dashboard & Main Platform Shell (stationary Header, smooth content transitions) */}
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/home" element={<Navigate to="/" replace />} />
          <Route path="/index.html" element={<Navigate to="/" replace />} />

          {/* Protected profile */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route path="/profile.html" element={<Navigate to="/profile" replace />} />

          {/* Public content pages */}
          <Route path="/donate" element={<DonatePage />} />
          <Route path="/donate.html" element={<Navigate to="/donate" replace />} />

          <Route path="/volunteer" element={<VolunteerPage />} />
          <Route path="/volunteer.html" element={<Navigate to="/volunteer" replace />} />

          <Route path="/organisations" element={<OrganisationsPage />} />
          <Route path="/organisations.html" element={<Navigate to="/organisations" replace />} />

          <Route path="/about" element={<AboutPage />} />
          <Route path="/about.html" element={<Navigate to="/about" replace />} />

          {/* 404 */}
          <Route path="/404" element={<NotFoundPage />} />
          <Route path="/404.html" element={<Navigate to="/404" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Standalone Auth pages */}
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />
        <Route path="/login.html" element={<Navigate to="/login" replace />} />

        <Route
          path="/signup"
          element={
            <PublicOnlyRoute>
              <SignupPage />
            </PublicOnlyRoute>
          }
        />
        <Route path="/signup.html" element={<Navigate to="/signup" replace />} />
      </Routes>
    </PageTransition>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
