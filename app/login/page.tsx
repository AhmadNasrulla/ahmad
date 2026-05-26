"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminApi, ApiError } from "../lib/api";
import { Brand } from "../components/Brand";
import { Lock, Loader2, AlertTriangle, ShieldCheck } from "../components/icons";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await adminApi.login(email.trim().toLowerCase(), password);
      router.push("/verify-otp");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-grid relative min-h-screen flex items-center justify-center px-4 py-16">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/0 via-slate-950/70 to-slate-950" />
      <div className="relative w-full max-w-md">
        <Brand subtitle="Backup Console" />

        <form
          onSubmit={submit}
          className="mt-6 rounded-2xl border border-slate-800/80 bg-slate-900/70 backdrop-blur p-7 shadow-2xl shadow-black/40"
        >
          <h2 className="text-xl font-semibold tracking-tight text-slate-100">Sign in</h2>
          <p className="mt-1 text-sm text-slate-400">
            Super-admin only. A one-time code will be emailed for verification.
          </p>

          <div className="mt-5 space-y-4">
            <label className="block">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Email</span>
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 block w-full rounded-xl border border-slate-700/80 bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-100 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30"
                placeholder="you@example.com"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Password</span>
              <div className="relative mt-1.5">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full rounded-xl border border-slate-700/80 bg-slate-950/60 pl-10 pr-3 py-2.5 text-sm text-slate-100 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30"
                  placeholder="••••••••"
                />
              </div>
            </label>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={busy || !email || !password}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-900/40 hover:bg-blue-500 active:bg-blue-700 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            {busy ? "Sending code…" : "Continue with email code"}
          </button>

          <p className="mt-5 text-[11px] leading-relaxed text-slate-500">
            This area is restricted and logged. Unsuccessful attempts are rate-limited
            and reported.
          </p>
        </form>
      </div>
    </div>
  );
}
