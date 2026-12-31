"use client";

import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Lock } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { resetPassword } = useAuth();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!token) {
      setError("Invalid or missing reset token.");
      return;
    }
    if (password.length < 10) {
      setError("Password must be at least 10 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    const res = await resetPassword({ token, newPassword: password });
    setSubmitting(false);
    if (!res.success) {
      setError(res.error || "Could not reset password.");
      return;
    }
    setDone(true);
    setTimeout(() => router.push("/account"), 1500);
  };

  return (
    <div className="mx-auto w-full max-w-md px-4 py-12">
      <div className="bg-surface border border-line rounded-card p-6 shadow-soft space-y-5">
        <h1 className="text-xl font-bold text-ink text-center">Set a new password</h1>

        {done ? (
          <div className="text-center space-y-3">
            <p className="text-sm text-success font-semibold">
              Password updated! Redirecting to sign in...
            </p>
            <Link href="/account" className="text-xs font-bold text-brand hover:underline">
              Go to Account
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="text-xs text-brand font-semibold bg-brand-tint border border-brand-line rounded-btn px-3 py-2">
                {error}
              </div>
            )}
            <div className="space-y-1.5">
              <label htmlFor="new-pwd" className="block text-xs font-bold text-ink">
                New password (min 10 chars)
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  id="new-pwd"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-btn border border-line bg-surface pl-9 pr-3 py-2.5 text-sm text-ink outline-none focus:border-brand"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="confirm-pwd" className="block text-xs font-bold text-ink">
                Confirm password
              </label>
              <input
                id="confirm-pwd"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full rounded-btn border border-line bg-surface px-3 py-2.5 text-sm text-ink outline-none focus:border-brand"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-btn bg-brand text-white text-xs font-bold uppercase tracking-wider hover:bg-brand-dark disabled:opacity-60"
            >
              {submitting ? "Updating..." : "Update password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-[40vh]" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
