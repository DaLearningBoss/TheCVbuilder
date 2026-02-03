"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  registerUser,
  loginUser,
  logoutUser,
  getMe,
  type UserResponse,
} from "@/lib/api";

// ---------- Types ----------

interface AuthContextType {
  user: UserResponse | null;
  isLoading: boolean;
  isPro: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    email: string,
    password: string,
    full_name?: string
  ) => Promise<void>;
  logout: () => void;
}

// ---------- Context ----------

const AuthContext = createContext<AuthContextType | null>(null);

// ---------- Provider ----------

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // Check for existing token on mount
  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      setIsLoading(false);
      return;
    }

    getMe()
      .then((userData) => setUser(userData))
      .catch(() => {
        // Token invalid or expired -- clear it
        localStorage.removeItem("access_token");
      })
      .finally(() => setIsLoading(false));
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const tokenData = await loginUser(email, password);
      localStorage.setItem("access_token", tokenData.access_token);
      const userData = await getMe();
      setUser(userData);
      router.push("/dashboard");
    },
    [router]
  );

  const register = useCallback(
    async (email: string, password: string, full_name?: string) => {
      const tokenData = await registerUser(email, password, full_name);
      localStorage.setItem("access_token", tokenData.access_token);
      const userData = await getMe();
      setUser(userData);
      router.push("/dashboard");
    },
    [router]
  );

  const logout = useCallback(() => {
    localStorage.removeItem("access_token");
    setUser(null);
    // Fire-and-forget server logout
    logoutUser().catch(() => {});
    router.push("/login");
  }, [router]);

  // Compute isPro from subscription tier
  const isPro = user?.subscription_tier === "pro";

  return (
    <AuthContext.Provider value={{ user, isLoading, isPro, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// ---------- Hook ----------

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
