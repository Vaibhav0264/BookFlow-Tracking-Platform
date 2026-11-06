/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  ApiError,
  getCurrentUser,
  loginUser,
  logoutUser,
  refreshSession,
  registerUser,
  type AuthUser,
  type LoginCredentials,
  type RegisterCredentials,
} from "../api/authApi";

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  login: (credentials: LoginCredentials) => Promise<AuthUser>;
  register: (credentials: RegisterCredentials) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<AuthUser>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Prevent duplicate initial session requests in React StrictMode.
 * This matters because refresh tokens are rotated by the backend.
 */
let initialSessionPromise: Promise<AuthUser | null> | null = null;

async function initializeSession(): Promise<AuthUser | null> {
  try {
    return await getCurrentUser();
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      try {
        return await refreshSession();
      } catch {
        return null;
      }
    }

    return null;
  }
}

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    if (!initialSessionPromise) {
      initialSessionPromise = initializeSession();
    }

    initialSessionPromise
      .then((initialUser) => {
        if (mounted) {
          setUser(initialUser);
        }
      })
      .catch(() => {
        if (mounted) {
          setUser(null);
        }
      })
      .finally(() => {
        if (mounted) {
          setIsLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  const login = async (credentials: LoginCredentials): Promise<AuthUser> => {
    const authenticatedUser = await loginUser(credentials);

    setUser(authenticatedUser);

    return authenticatedUser;
  };

  const register = async (
    credentials: RegisterCredentials,
  ): Promise<AuthUser> => {
    const registeredUser = await registerUser(credentials);

    setUser(registeredUser);

    return registeredUser;
  };

  const logout = async (): Promise<void> => {
    await logoutUser();
    setUser(null);
  };

  const refreshUser = async (): Promise<AuthUser> => {
    const currentUser = await getCurrentUser();

    setUser(currentUser);

    return currentUser;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
