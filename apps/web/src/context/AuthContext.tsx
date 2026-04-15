/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import { apiRequest } from "../lib/api";
import {
  clearSession,
  getStoredUser,
  getToken,
  storeSession,
} from "../lib/auth";
import type { AuthResponse, User } from "../types";

type AuthContextValue = {
  token: string | null;
  user: User | null;
  loading: boolean;
  completeLogin: (payload: AuthResponse) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(() => getToken());
  const [user, setUser] = useState<User | null>(() => getStoredUser());
  const [loading, setLoading] = useState<boolean>(Boolean(getToken()));

  const logout = useCallback(() => {
    clearSession();
    setToken(null);
    setUser(null);
    setLoading(false);
  }, []);

  const completeLogin = useCallback((payload: AuthResponse) => {
    storeSession(payload.accessToken, payload.user);
    setToken(payload.accessToken);
    setUser(payload.user);
    setLoading(false);
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = getToken();
    if (!activeToken) {
      logout();
      return;
    }

    setLoading(true);
    try {
      const me = await apiRequest<User>("/auth/me", { token: activeToken });
      storeSession(activeToken, me);
      setToken(activeToken);
      setUser(me);
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    if (token && !user) {
      void refreshUser();
    } else {
      setLoading(false);
    }
  }, [refreshUser, token, user]);

  const value = useMemo(
    () => ({ token, user, loading, completeLogin, logout, refreshUser }),
    [completeLogin, loading, logout, refreshUser, token, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
