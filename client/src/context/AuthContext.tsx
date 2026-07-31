import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api } from "../api/client";
import { UserSummary, Workspace } from "../types";

interface AuthState {
  user: UserSummary | null;
  workspaces: Workspace[];
  activeWorkspaceId: string | null;
  loading: boolean;
  setActiveWorkspaceId: (id: string) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, workspaceName?: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState<string | null>(
    localStorage.getItem("activeWorkspaceId")
  );
  const [loading, setLoading] = useState(true);

  function setActiveWorkspaceId(id: string) {
    localStorage.setItem("activeWorkspaceId", id);
    setActiveWorkspaceIdState(id);
  }

  async function refresh() {
    const token = localStorage.getItem("token");
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get("/auth/me");
      setUser(data.user);
      setWorkspaces(data.workspaces);
      if (!activeWorkspaceId && data.workspaces[0]) {
        setActiveWorkspaceId(data.workspaces[0].id);
      }
    } catch {
      localStorage.removeItem("token");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function login(email: string, password: string) {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("token", data.token);
    setUser(data.user);
    await refresh();
  }

  async function register(name: string, email: string, password: string, workspaceName?: string) {
    const { data } = await api.post("/auth/register", { name, email, password, workspaceName });
    localStorage.setItem("token", data.token);
    setUser(data.user);
    setActiveWorkspaceId(data.workspace.id);
    await refresh();
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("activeWorkspaceId");
    setUser(null);
    setWorkspaces([]);
  }

  return (
    <AuthContext.Provider
      value={{ user, workspaces, activeWorkspaceId, loading, setActiveWorkspaceId, login, register, logout, refresh }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
