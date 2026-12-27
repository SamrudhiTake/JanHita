import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ShieldAlert, Loader2 } from 'lucide-react';

export default function ProtectedRoute({ children, requireAdmin = false }) {
  const { user, profile, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface">
        <div className="flex flex-col items-center gap-3 text-light-on-surface-variant">
          <Loader2 className="w-7 h-7 animate-spin text-light-primary" />
          <span className="font-label text-label-md">Verifying session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    const loginPath = requireAdmin ? '/admin/login' : '/login';
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface p-gutter-md">
        <div className="max-w-md w-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg text-center flex flex-col items-center gap-gutter-md">
          <span className="w-12 h-12 rounded-full bg-light-error-container text-light-on-error-container inline-flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </span>
          <div>
            <h1 className="font-headline text-headline-sm text-light-on-surface">Administrator Access Required</h1>
            <p className="font-body text-body-md text-light-on-surface-variant mt-1">
              Your account ({profile?.email || user.email}) has the <span className="font-label text-light-on-surface">citizen</span> role and cannot access municipal admin operations.
            </p>
          </div>
          <a
            href="/citizen"
            className="px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors duration-state-change"
          >
            Return to Citizen Portal
          </a>
        </div>
      </div>
    );
  }

  return children;
}
