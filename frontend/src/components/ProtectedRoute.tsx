import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0E11] flex flex-col items-center justify-center gap-3 text-[#9AA6B2]">
        <div className="h-10 w-10 rounded-full border-2 border-[#C8A252]/30 border-t-[#C8A252] animate-spin" />
        <p className="font-mono text-xs tracking-widest uppercase">Authenticating Forensic Session...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
