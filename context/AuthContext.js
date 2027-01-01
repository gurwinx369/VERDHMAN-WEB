"use client";

import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  isMockMode,
  apiClient,
  setCsrfToken,
  setSessionExpiredHandler,
} from "@/services/apiClient";

const AuthContext = createContext(null);

const MOCK_STORAGE_KEY = "vardhman-mock-auth-v1";
const DEFAULT_DEMO_USER = {
  id: "demo-user-001",
  name: "Rohan",
  email: "rohan.sharma@email.com",
  provider: "demo",
};

export function AuthProvider({ children }) {
  const mock = isMockMode();
  const [authUser, setAuthUser] = useState(mock ? DEFAULT_DEMO_USER : null);
  const [isHydrated, setIsHydrated] = useState(false);

  const hydrateSession = useCallback(async () => {
    if (mock) {
      try {
        const raw = localStorage.getItem(MOCK_STORAGE_KEY);
        if (raw === "SIGNED_OUT") setAuthUser(null);
        else if (raw && raw !== "SIGNED_IN_DEFAULT") {
          const parsed = JSON.parse(raw);
          setAuthUser(parsed?.email ? parsed : DEFAULT_DEMO_USER);
        } else {
          setAuthUser(DEFAULT_DEMO_USER);
        }
      } catch {
        setAuthUser(DEFAULT_DEMO_USER);
      } finally {
        setIsHydrated(true);
      }
      return;
    }

    const res = await apiClient.get("auth/me");
    if (res.success && res.data) {
      setAuthUser(res.data.user || res.data);
    } else {
      setAuthUser(null);
    }
    setIsHydrated(true);
  }, [mock]);

  useEffect(() => {
    setSessionExpiredHandler(() => {
      if (!mock) {
        setCsrfToken("");
        setAuthUser(null);
      }
    });
    const timer = setTimeout(() => {
      hydrateSession();
    }, 0);
    return () => {
      clearTimeout(timer);
      setSessionExpiredHandler(null);
    };
  }, [hydrateSession, mock]);

  const signInWithGoogle = useCallback(
    async (idToken) => {
      if (mock) {
        const next = {
          id: "demo-google-001",
          name: "Rohan",
          email: "rohan.sharma@gmail.com",
          provider: "google",
        };
        try {
          localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        setAuthUser(next);
        return { success: true, user: next };
      }

      if (!idToken) {
        return { success: false, error: "Missing Google sign-in token." };
      }
      const res = await apiClient.post("auth/google", { idToken });
      if (!res.success) {
        return { success: false, error: res.error?.message || "Google sign-in failed." };
      }
      if (res.data?.csrfToken) setCsrfToken(res.data.csrfToken);
      const user = res.data?.user || null;
      setAuthUser(user);
      return { success: true, user };
    },
    [mock]
  );

  const signInWithEmail = useCallback(
    async (email, password) => {
      const cleanEmail = String(email || "").trim().toLowerCase();
      if (mock) {
        const localPart = cleanEmail.split("@")[0] || "Customer";
        const derivedName =
          localPart.charAt(0).toUpperCase() + localPart.slice(1).replace(/[._-]+/g, " ");
        const next = {
          id: "demo-email-001",
          name: derivedName,
          email: cleanEmail,
          provider: "email",
        };
        try {
          localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        setAuthUser(next);
        return { success: true, user: next };
      }

      const res = await apiClient.post("auth/customer/login", {
        email: cleanEmail,
        password: String(password || ""),
      });
      if (!res.success) {
        return { success: false, error: res.error?.message || "Invalid email or password." };
      }
      if (res.data?.csrfToken) setCsrfToken(res.data.csrfToken);
      const user = res.data?.user || null;
      setAuthUser(user);
      return { success: true, user };
    },
    [mock]
  );

  const registerCustomer = useCallback(
    async ({ name, email, password, phone }) => {
      const cleanEmail = String(email || "").trim().toLowerCase();
      if (mock) {
        return signInWithEmail(cleanEmail, password);
      }

      const payload = {
        name: String(name || "").trim(),
        email: cleanEmail,
        password: String(password || ""),
      };
      const cleanPhone = String(phone || "").trim();
      if (cleanPhone) payload.phone = cleanPhone;

      const res = await apiClient.post("auth/register", payload);
      if (!res.success) {
        return { success: false, error: res.error?.message || "Could not create account." };
      }
      if (res.data?.csrfToken) setCsrfToken(res.data.csrfToken);
      const user = res.data?.user || null;
      setAuthUser(user);
      return { success: true, user };
    },
    [mock, signInWithEmail]
  );

  const forgotPassword = useCallback(
    async (email) => {
      if (mock) return { success: true };
      const res = await apiClient.post("auth/password/forgot", {
        email: String(email || "").trim().toLowerCase(),
      });
      return res.success
        ? { success: true }
        : { success: false, error: res.error?.message || "Could not send reset link." };
    },
    [mock]
  );

  const resetPassword = useCallback(
    async ({ token, newPassword }) => {
      if (mock) return { success: true };
      const res = await apiClient.post("auth/password/reset", {
        token: String(token || "").trim(),
        newPassword: String(newPassword || ""),
      });
      return res.success
        ? { success: true }
        : { success: false, error: res.error?.message || "Could not reset password." };
    },
    [mock]
  );

  const signOut = useCallback(async () => {
    if (mock) {
      try {
        localStorage.setItem(MOCK_STORAGE_KEY, "SIGNED_OUT");
      } catch {
        // Ignore
      }
      setAuthUser(null);
      return;
    }

    await apiClient.post("auth/logout", {});
    setCsrfToken("");
    setAuthUser(null);
  }, [mock]);

  const value = useMemo(
    () => ({
      authUser,
      isSignedIn: Boolean(authUser),
      isHydrated,
      signInWithGoogle,
      signInWithEmail,
      registerCustomer,
      forgotPassword,
      resetPassword,
      signOut,
      refreshAuth: hydrateSession,
      isMockAuth: mock,
    }),
    [
      authUser,
      isHydrated,
      signInWithGoogle,
      signInWithEmail,
      registerCustomer,
      forgotPassword,
      resetPassword,
      signOut,
      hydrateSession,
      mock,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
