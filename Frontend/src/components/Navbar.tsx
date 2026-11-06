import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Menu,
  X,
  User,
  BookOpen,
  LogOut,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

interface NavbarProps {
  onMenuClick: () => void;
  isMobileMenuOpen?: boolean;
}

const Navbar = ({
  onMenuClick,
  isMobileMenuOpen = false,
}: NavbarProps) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const handleLogout = async () => {
    setLogoutError("");
    setIsLoggingOut(true);

    try {
      await logout();

      navigate("/login", {
        replace: true,
      });
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : "Unable to log out. Please try again.",
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  const roleLabel =
    user?.role === "ADMIN"
      ? "Administrator"
      : "Member";

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">

      <div className="h-16 px-4 sm:px-6 flex items-center justify-between">

        {/* Left side */}
        <div className="flex items-center gap-3">

          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
            aria-label={
              isMobileMenuOpen
                ? "Close navigation menu"
                : "Open navigation menu"
            }
          >
            {isMobileMenuOpen ? (
              <X size={22} />
            ) : (
              <Menu size={22} />
            )}
          </button>

          {/* Brand */}
          <Link
            to="/"
            className="flex items-center gap-2 text-lg font-bold text-slate-900"
          >
            <BookOpen className="w-6 h-6 text-blue-600" />
            <span>BookFlow</span>
          </Link>

        </div>

        {/* Right side */}
        <div className="flex items-center gap-3 sm:gap-5">

          {/* User information */}
          <div className="flex items-center gap-2">

            <div className="hidden sm:block text-right">
              <p className="text-sm font-semibold text-slate-900">
                {user?.name || "User"}
              </p>

              <p className="text-xs text-slate-500">
                {roleLabel}
              </p>
            </div>

            <div className="w-9 h-9 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
              <User size={18} />
            </div>

          </div>

          {/* Logout */}
          <button
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors"
            aria-label="Logout"
          >
            <LogOut size={18} />

            <span className="hidden sm:inline">
              {isLoggingOut ? "Logging out..." : "Logout"}
            </span>
          </button>

        </div>

      </div>

      {/* Logout error */}
      {logoutError && (
        <div
          role="alert"
          className="px-4 py-2 bg-red-50 text-red-700 text-sm text-center"
        >
          {logoutError}
        </div>
      )}

    </nav>
  );
};

export default Navbar;