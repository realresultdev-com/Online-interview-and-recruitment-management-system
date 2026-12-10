import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import LoadingSkeleton from './LoadingSkeleton';

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl p-8">
        <LoadingSkeleton rows={3} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    const fallbackByRole = {
      admin: '/admin/dashboard',
      recruiter: '/recruiter/dashboard',
      interviewer: '/interviewer/dashboard',
      candidate: '/candidate/dashboard',
    };
    return <Navigate to={fallbackByRole[user.role] || '/'} replace />;
  }

  return children;
}
