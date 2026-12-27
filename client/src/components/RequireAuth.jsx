import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ErrorState } from "./LoadingState";

export function RequireAuth({ children }) {
  const { user, loading, authError, retrySession } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="grid min-h-screen place-items-center text-sm text-muted">Loading your workspace…</div>;
  }
  if (authError) {
    return <div className="mx-auto grid min-h-screen max-w-lg place-items-center px-5"><ErrorState message={`Could not verify your session: ${authError}`} onRetry={retrySession} /></div>;
  }
  return user ? children : <Navigate to="/login" replace state={{ from: location }} />;
}
