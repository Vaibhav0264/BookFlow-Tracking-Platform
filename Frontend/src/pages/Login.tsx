import { useEffect, useState, type FormEvent } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { GOOGLE_AUTH_URL } from "../api/authApi";

export default function Login() {
  const { login, user, isLoading } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const googleFailed =
    searchParams.get("error") === "google_auth_failed";

  useEffect(() => {
    if (!isLoading && user) {
      navigate("/", { replace: true });
    }
  }, [user, isLoading, navigate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await login({
        email: email.trim(),
        password,
      });

      const state = location.state as
        | { from?: { pathname?: string } }
        | null;

      const destination = state?.from?.pathname || "/";

      navigate(destination, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign in. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl grid lg:grid-cols-2 bg-white rounded-3xl shadow-xl overflow-hidden">

        {/* Left branding section */}
        <section className="hidden lg:flex flex-col justify-between bg-slate-950 text-white p-12">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-600 rounded-xl">
                <BookOpen size={25} />
              </div>

              <span className="text-2xl font-bold tracking-tight">
                BookFlow
              </span>
            </div>

            <div className="mt-24">
              <p className="text-blue-400 font-semibold text-sm uppercase tracking-widest">
                Your digital library
              </p>

              <h1 className="text-5xl font-bold leading-tight mt-4">
                Manage your
                <span className="text-blue-400"> library </span>
                with clarity.
              </h1>

              <p className="text-slate-400 mt-6 leading-7 max-w-md">
                Keep your books organized, track your collection
                and manage your library from one place.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm text-slate-400">
            <ShieldCheck size={18} className="text-blue-400" />
            Secure authentication
          </div>
        </section>

        {/* Login form */}
        <section className="p-6 sm:p-10 lg:p-14 flex items-center">
          <div className="w-full max-w-md mx-auto">

            <div className="lg:hidden flex items-center gap-2 mb-10">
              <BookOpen className="text-blue-600" size={28} />
              <span className="text-xl font-bold text-slate-900">
                BookFlow
              </span>
            </div>

            <p className="text-sm font-semibold text-blue-600">
              WELCOME BACK
            </p>

            <h2 className="text-3xl font-bold text-slate-900 mt-2">
              Sign in to your account
            </h2>

            <p className="text-slate-500 mt-2 mb-8">
              Enter your credentials to continue.
            </p>

            {(error || googleFailed) && (
              <div
                role="alert"
                className="mb-5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm"
              >
                {error ||
                  "Google sign-in could not be completed. Please try again."}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-slate-700 mb-2"
                >
                  Email address
                </label>

                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-slate-700 mb-2"
                >
                  Password
                </label>

                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    minLength={10}
                    value={password}
                    onChange={(event) =>
                      setPassword(event.target.value)
                    }
                    placeholder="Enter your password"
                    className="w-full px-4 py-3 pr-12 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((previous) => !previous)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition-colors"
              >
                {isSubmitting ? "Signing in..." : "Sign in"}
                {!isSubmitting && <ArrowRight size={18} />}
              </button>
            </form>

            <div className="relative my-7">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>

              <div className="relative flex justify-center">
                <span className="px-3 bg-white text-sm text-slate-500">
                  OR CONTINUE WITH
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.location.assign(GOOGLE_AUTH_URL)}
              className="w-full flex items-center justify-center gap-3 border border-slate-300 hover:bg-slate-50 py-3 rounded-xl font-medium text-slate-700 transition-colors"
            >
              <span className="font-bold text-lg text-blue-600">G</span>
              Continue with Google
            </button>

            <p className="text-center text-sm text-slate-500 mt-8">
              Don't have an account?{" "}
              <Link
                to="/register"
                className="font-semibold text-blue-600 hover:text-blue-700"
              >
                Create account
              </Link>
            </p>

          </div>
        </section>
      </div>
    </main>
  );
}