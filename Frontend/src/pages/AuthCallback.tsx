import { Navigate } from "react-router-dom";
import { BookOpen } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function AuthCallback() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <BookOpen className="mx-auto text-blue-600 mb-4" size={36} />

          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />

          <h2 className="font-semibold text-slate-800">
            Completing Google sign-in
          </h2>

          <p className="text-sm text-slate-500 mt-2">
            Verifying your session...
          </p>
        </div>
      </main>
    );
  }

  return (
    <Navigate to={user ? "/" : "/login?error=google_auth_failed"} replace />
  );
}
