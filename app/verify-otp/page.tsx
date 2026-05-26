"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminApi, ApiError } from "../lib/api";
import { Brand } from "../components/Brand";
import { OtpInput } from "../components/OtpInput";
import { AlertTriangle, KeyRound, Loader2 } from "../components/icons";

export default function VerifyLoginOtpPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const verify = async (value: string) => {
    if (value.length !== 6) return;
    setError(null);
    setBusy(true);
    try {
      await adminApi.verifyLoginOtp(value);
      router.push("/backups");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Invalid code");
      setCode("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-grid relative min-h-screen flex items-center justify-center px-4 py-16">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/0 via-slate-950/70 to-slate-950" />
      <div className="relative w-full max-w-md">
        <Brand subtitle="Verification" />
        <div className="mt-6 rounded-2xl border border-slate-800/80 bg-slate-900/70 backdrop-blur p-7 shadow-2xl shadow-black/40">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-amber-300" />
            <h2 className="text-xl font-semibold tracking-tight text-slate-100">Enter the 6-digit code</h2>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            We sent a code to the registered super-admin email. It expires in 5 minutes.
          </p>

          <div className="mt-6">
            <OtpInput
              value={code}
              onChange={setCode}
              onComplete={verify}
              disabled={busy}
            />
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => verify(code)}
            disabled={busy || code.length < 6}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-900/40 hover:bg-blue-500 active:bg-blue-700 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {busy ? "Verifying…" : "Verify and continue"}
          </button>

          <button
            type="button"
            onClick={() => router.push("/login")}
            className="mt-3 w-full text-xs text-slate-400 hover:text-slate-200"
          >
            Use a different account
          </button>
        </div>
      </div>
    </div>
  );
}
