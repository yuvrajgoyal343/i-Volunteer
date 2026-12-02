// ProtectedRoute.jsx — Redirects to /login if not authenticated
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import PageLoader from './PageLoader';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <PageLoader />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
