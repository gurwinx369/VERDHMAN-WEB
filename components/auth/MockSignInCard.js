"use client";

import { useState, useEffect, useRef } from "react";
import { Mail, Lock, User, Phone, LogIn } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

export default function MockSignInCard({
  title = "Sign in to continue",
  subtitle = "Your cart and progress stay safely saved.",
  onSuccess,
}) {
  const {
    signInWithGoogle,
    signInWithEmail,
    registerCustomer,
    forgotPassword,
    isMockAuth,
  } = useAuth();

  const [mode, setMode] = useState("login"); // login | register | forgot
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const googleBtnRef = useRef(null);

  // Load Google Identity Services button when live & configured
  useEffect(() => {
    if (isMockAuth || !GOOGLE_CLIENT_ID || mode === "forgot" || typeof window === "undefined") {
      return;
    }

    const initGis = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          if (!response?.credential) return;
          setSubmitting(true);
          setBanner("");
          const res = await signInWithGoogle(response.credential);
          setSubmitting(false);
          if (res.success) onSuccess?.();
          else setBanner(res.error || "Google sign-in failed.");
        },
      });
      googleBtnRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: "outline",
        size: "large",
        width: 340,
      });
    };

    if (window.google?.accounts?.id) {
      initGis();
      return;
    }

    const scriptId = "google-gis-sdk";
    let script = document.getElementById(scriptId);
    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", initGis);
    return () => script.removeEventListener("load", initGis);
  }, [isMockAuth, mode, signInWithGoogle, onSuccess]);

  const handleMockGoogle = async () => {
    setSubmitting(true);
    setBanner("");
    const res = await signInWithGoogle();
    setSubmitting(false);
    if (res.success) onSuccess?.();
    else setBanner(res.error || "Google sign-in failed.");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBanner("");
    setNotice("");
    const nextErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (mode === "register") {
      if (name.trim().length < 2) {
        nextErrors.name = "Name must be at least 2 characters.";
      }
      if (password.length < 10) {
        nextErrors.password = "Password must be at least 10 characters.";
      }
      const cleanPhone = phone.replace(/\D/g, "");
      if (phone.trim() && !/^[6-9]\d{9}$/.test(cleanPhone.slice(-10))) {
        nextErrors.phone = "Enter a valid 10-digit Indian mobile number.";
      }
    } else if (mode === "login") {
      const minLen = isMockAuth ? 6 : 1;
      if (password.length < minLen) {
        nextErrors.password = isMockAuth
          ? "Password must be at least 6 characters."
          : "Enter your password.";
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    let res;
    if (mode === "forgot") {
      res = await forgotPassword(trimmedEmail);
      setSubmitting(false);
      if (res.success) {
        setNotice("If an account exists for this email, a password reset link has been sent.");
      } else {
        setBanner(res.error || "Could not send reset link.");
      }
      return;
    }

    if (mode === "register") {
      res = await registerCustomer({
        name: name.trim(),
        email: trimmedEmail,
        password,
        phone: phone.trim() || undefined,
      });
    } else {
      res = await signInWithEmail(trimmedEmail, password);
    }

    setSubmitting(false);
    if (!res.success) {
      setBanner(res.error || "Authentication failed. Please try again.");
      return;
    }
    onSuccess?.();
  };

  return (
    <div className="bg-surface border border-line rounded-card p-5 sm:p-7 shadow-soft max-w-md w-full mx-auto space-y-5">
      <div className="space-y-1.5 text-center">
        {isMockAuth && (
          <span className="inline-block px-2.5 py-0.5 rounded-pill bg-warning-tint text-warning border border-amber-200 text-[10px] font-bold uppercase tracking-wider">
            Mock sign-in · Frontend demo
          </span>
        )}
        <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
          {mode === "register"
            ? "Create your account"
            : mode === "forgot"
              ? "Reset your password"
              : title}
        </h1>
        <p className="text-xs sm:text-sm text-muted">
          {mode === "forgot"
            ? "Enter your email to receive a password reset link."
            : subtitle}
        </p>
      </div>

      {banner && (
        <div
          role="alert"
          className="text-xs text-brand font-semibold bg-brand-tint border border-brand-line rounded-btn px-3 py-2"
        >
          {banner}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="text-xs text-success font-semibold bg-success-tint border border-green-200 rounded-btn px-3 py-2"
        >
          {notice}
        </div>
      )}

      {mode !== "forgot" && (
        <>
          {isMockAuth ? (
            <button
              type="button"
              disabled={submitting}
              onClick={handleMockGoogle}
              className="motion-btn w-full py-2.5 px-4 rounded-btn border border-line-strong bg-surface hover:bg-tile text-ink text-xs sm:text-sm font-bold flex items-center justify-center gap-2.5 disabled:opacity-60"
            >
              Continue with Google
            </button>
          ) : GOOGLE_CLIENT_ID ? (
            <div ref={googleBtnRef} className="flex justify-center min-h-[42px]" />
          ) : null}

          {(isMockAuth || GOOGLE_CLIENT_ID) && (
            <div className="relative flex items-center justify-center">
              <div className="border-t border-line w-full" />
              <span className="bg-surface px-3 text-[11px] font-medium uppercase tracking-wider text-muted absolute">
                or
              </span>
            </div>
          )}
        </>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {mode === "register" && (
          <>
            <div className="space-y-1.5">
              <label htmlFor="auth-name" className="block text-xs font-bold text-ink">
                Full name
              </label>
              <div className="relative">
                <User
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((p) => ({ ...p, name: "" }));
                  }}
                  placeholder="Parent or student name"
                  className="w-full rounded-btn border border-line bg-surface pl-9 pr-3 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none"
                />
              </div>
              {errors.name && <p className="text-xs text-brand font-medium">{errors.name}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auth-phone" className="block text-xs font-bold text-ink">
                Mobile number <span className="text-muted font-normal">(optional)</span>
              </label>
              <div className="relative">
                <Phone
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  autoComplete="tel-national"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value.replace(/\D/g, "").slice(0, 10));
                    if (errors.phone) setErrors((p) => ({ ...p, phone: "" }));
                  }}
                  placeholder="10-digit Indian mobile"
                  className="w-full rounded-btn border border-line bg-surface pl-9 pr-3 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none font-tabular"
                />
              </div>
              {errors.phone && <p className="text-xs text-brand font-medium">{errors.phone}</p>}
            </div>
          </>
        )}

        <div className="space-y-1.5">
          <label htmlFor="auth-email" className="block text-xs font-bold text-ink">
            Email address
          </label>
          <div className="relative">
            <Mail
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
              }}
              aria-invalid={Boolean(errors.email)}
              placeholder="parent@example.com"
              className="w-full rounded-btn border border-line bg-surface pl-9 pr-3 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none"
            />
          </div>
          {errors.email && <p className="text-xs text-brand font-medium">{errors.email}</p>}
        </div>

        {mode !== "forgot" && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="auth-password" className="block text-xs font-bold text-ink">
                Password
              </label>
              {mode === "login" && !isMockAuth && (
                <button
                  type="button"
                  onClick={() => {
                    setMode("forgot");
                    setErrors({});
                    setBanner("");
                    setNotice("");
                  }}
                  className="text-[11px] font-semibold text-brand hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: "" }));
                }}
                aria-invalid={Boolean(errors.password)}
                placeholder={
                  mode === "register" ? "At least 10 characters" : "Enter your password"
                }
                className="w-full rounded-btn border border-line bg-surface pl-9 pr-3 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none"
              />
            </div>
            {errors.password && (
              <p className="text-xs text-brand font-medium">{errors.password}</p>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="motion-btn w-full py-2.5 px-4 rounded-btn bg-brand hover:bg-brand-dark text-white text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-60 shadow-soft"
        >
          <LogIn size={16} aria-hidden="true" />
          {submitting
            ? "Please wait..."
            : mode === "register"
              ? "Create account"
              : mode === "forgot"
                ? "Send reset link"
                : "Sign in"}
        </button>
      </form>

      <div className="text-center text-xs text-muted pt-1">
        {mode === "login" ? (
          <>
            New here?{" "}
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setErrors({});
                setBanner("");
                setNotice("");
              }}
              className="font-bold text-brand hover:underline"
            >
              Create an account
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setErrors({});
              setBanner("");
              setNotice("");
            }}
            className="font-bold text-brand hover:underline"
          >
            Back to sign in
          </button>
        )}
      </div>
    </div>
  );
}
