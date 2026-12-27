import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, getErrorMessage } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  const loadCurrentUser = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/auth/me");
      setUser(data.user);
      setAuthError("");
    } catch (error) {
      if (error.response?.status === 401) {
        setUser(null);
        setAuthError("");
      } else {
        setAuthError(getErrorMessage(error));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadCurrentUser(); }, [loadCurrentUser]);

  const value = useMemo(() => ({
    user,
    loading,
    authError,
    retrySession: loadCurrentUser,
    async login(credentials) {
      const { data } = await api.post("/auth/login", credentials);
      setUser(data.user);
      setAuthError("");
    },
    async register(details) {
      const { data } = await api.post("/auth/register", details);
      setUser(data.user);
      setAuthError("");
    },
    async logout() {
      await api.post("/auth/logout");
      setUser(null);
    }
  }), [user, loading, authError, loadCurrentUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
