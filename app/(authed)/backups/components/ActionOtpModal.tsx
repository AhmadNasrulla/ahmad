"use client";

import { useEffect, useState } from "react";
import { adminApi, ApiError } from "../../../lib/api";
import { OtpInput } from "../../../components/OtpInput";
import { AlertTriangle, KeyRound, Loader2, ShieldCheck } from "../../../components/icons";

/**
 * Step-up OTP modal shown before downloading or restoring an encrypted backup.
 *
 * 1. Mounts → calls request-otp on the backend → email goes out.
 * 2. User pastes/types the 6-digit code → verify-otp returns a one-shot
 *    `action_token`.
 * 3. The token is returned to the parent via `onConfirmed(token)`. The parent
 *    is responsible for performing the actual download or restore call with
 *    the `X-Action-Token` header within ~3 minutes.
 *
 * The modal will not close on backdrop click — destructive flows require an
 * intentional cancel.
 */
export function ActionOtpModal({
  backupId, action, filename, onClose, onConfirmed,
}: {
  backupId: string;
  action: "download" | "restore";
  filename: string;
  onClose: () => void;
  onConfirmed: (actionToken: string) => void;
}) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [issuing, setIssuing] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [maskedTo, setMaskedTo] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIssuing(true);
    adminApi.requestActionOtp(backupId, action)
      .then((r) => { if (!cancelled) { setMaskedTo(r.delivered_to); } })
      .catch((e) => { if (!cancelled) setError(e instanceof ApiError ? e.message : "Could not send code"); })
      .finally(() => { if (!cancelled) setIssuing(false); });
    return () => { cancelled = true; };
  }, [backupId, action]);

  const verify = async (value: string) => {
    if (value.length !== 6) return;
    setError(null);
    setBusy(true);
    try {
      const r = await adminApi.verifyActionOtp(backupId, value);
      onConfirmed(r.action_token);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Invalid code");
      setCode("");
    } finally {
      setBusy(false);
    }
  };

  const titleByAction = action === "download" ? "Confirm download" : "Confirm restore";
  const tone = action === "restore" ? "danger" : "info";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className={`px-5 py-4 rounded-t-2xl ${tone === "danger" ? "bg-red-500/10 border-b border-red-500/30" : "bg-blue-500/10 border-b border-blue-500/30"}`}>
          <div className="flex items-center gap-2">
            <ShieldCheck className={`h-4 w-4 ${tone === "danger" ? "text-red-300" : "text-blue-300"}`} />
            <h3 className={`text-sm font-semibold ${tone === "danger" ? "text-red-100" : "text-blue-100"}`}>{titleByAction}</h3>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {action === "restore" && (
            <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2 text-xs text-red-200">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>
                Restoring will <strong>overwrite</strong> the current database with the contents of <code className="font-mono">{filename}</code>,
                then run <code className="font-mono">alembic upgrade head</code> to align the schema. Existing data after the backup point will be lost.
              </span>
            </div>
          )}

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <KeyRound className="h-3.5 w-3.5" />
            {issuing
              ? "Sending a verification code…"
              : maskedTo
                ? <>Code sent to <span className="font-medium text-slate-200">{maskedTo}</span>. Expires in 3 minutes.</>
                : "Enter the code from your inbox."}
          </div>

          <OtpInput value={code} onChange={setCode} onComplete={verify} disabled={busy || issuing} />

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-between items-center pt-1">
            <button
              type="button"
              onClick={onClose}
              className="text-xs text-slate-400 hover:text-slate-200"
            >Cancel</button>
            <button
              type="button"
              onClick={() => verify(code)}
              disabled={busy || code.length < 6}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold shadow-lg disabled:opacity-50 ${
                tone === "danger"
                  ? "bg-red-600 hover:bg-red-500 text-white shadow-red-900/40"
                  : "bg-blue-600 hover:bg-blue-500 text-white shadow-blue-900/40"
              }`}
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {busy ? "Verifying…" : action === "restore" ? "Verify & restore" : "Verify & download"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
