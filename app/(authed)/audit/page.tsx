"use client";

import { useEffect, useState } from "react";
import { adminApi, ApiError, type AuditRow } from "../../lib/api";
import { AlertTriangle, CheckCircle2, Loader2, RotateCcw, ScrollText } from "../../components/icons";

function rel(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString();
}

// Friendly labels for the action enum. Anything unmapped just falls through
// to its raw key so a new event type never crashes the page.
const ACTION_LABEL: Record<string, { label: string; tone: "info" | "ok" | "warn" | "danger" }> = {
  login_password_ok:        { label: "Login (password OK)",     tone: "info" },
  login_password_fail:      { label: "Login failed (password)", tone: "danger" },
  otp_issued:               { label: "OTP sent",                tone: "info" },
  otp_verified:             { label: "OTP verified",            tone: "ok" },
  otp_failed:               { label: "OTP failed",              tone: "danger" },
  otp_email_failed:         { label: "OTP email failed",        tone: "danger" },
  action_otp_issued:        { label: "Step-up OTP sent",        tone: "warn" },
  action_otp_verified:      { label: "Step-up OTP verified",    tone: "ok" },
  action_otp_failed:        { label: "Step-up OTP failed",      tone: "danger" },
  backup_list:              { label: "Backups listed",          tone: "info" },
  backup_run_requested:     { label: "Backup run requested",    tone: "info" },
  backup_download:          { label: "Backup downloaded",       tone: "warn" },
  backup_restore_started:   { label: "Restore started",         tone: "warn" },
  backup_restore_completed: { label: "Restore completed",       tone: "ok" },
  backup_restore_failed:    { label: "Restore failed",          tone: "danger" },
  admin_logout:             { label: "Logout",                  tone: "info" },
};

function ActionBadge({ action, success }: { action: string; success: boolean }) {
  const meta = ACTION_LABEL[action] ?? { label: action, tone: "info" as const };
  const tone = success ? meta.tone : "danger";
  const cls = {
    info: "bg-slate-700/40 text-slate-200 ring-slate-600/40",
    ok: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/20",
    warn: "bg-amber-500/15 text-amber-300 ring-amber-400/20",
    danger: "bg-red-500/15 text-red-300 ring-red-400/20",
  }[tone];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${cls}`}>
      {success ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
      {meta.label}
    </span>
  );
}

export default function AuditPage() {
  const [rows, setRows] = useState<AuditRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setError(null);
    try {
      const data = await adminApi.audit(200);
      setRows(data);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not load audit log");
    }
  };
  useEffect(() => { load(); }, []);

  const refresh = async () => { setRefreshing(true); try { await load(); } finally { setRefreshing(false); } };

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-400">
            <ScrollText className="h-3.5 w-3.5" /> Audit
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-100 mt-1">Activity log</h1>
          <p className="mt-1 text-sm text-slate-400">
            Every privileged action — logins, OTPs, downloads, restores. Append-only and visible to super-admins only.
          </p>
        </div>
        <button
          onClick={refresh}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
        >
          <RotateCcw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </header>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <section className="rounded-2xl border border-slate-800/80 bg-slate-900/60 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-900/80 text-[11px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-3 text-left font-medium">When</th>
              <th className="px-4 py-3 text-left font-medium">Action</th>
              <th className="px-4 py-3 text-left font-medium">By</th>
              <th className="px-4 py-3 text-left font-medium">Target</th>
              <th className="px-4 py-3 text-left font-medium">IP</th>
              <th className="px-4 py-3 text-left font-medium">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {rows === null && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                <Loader2 className="h-5 w-5 animate-spin inline-block" />
              </td></tr>
            )}
            {rows && rows.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                No audit entries yet.
              </td></tr>
            )}
            {rows?.map((r) => (
              <tr key={r.id} className="hover:bg-slate-900/40">
                <td className="px-4 py-3 text-slate-300 whitespace-nowrap text-xs">{rel(r.created_at)}</td>
                <td className="px-4 py-3"><ActionBadge action={r.action} success={r.success} /></td>
                <td className="px-4 py-3 text-slate-300 text-xs">
                  {r.user_id ? <span className="font-mono">{r.user_id.slice(0, 8)}…</span> : (r.email_attempted || "—")}
                </td>
                <td className="px-4 py-3 text-slate-400 text-xs font-mono">{r.target_id ? r.target_id.slice(0, 8) + "…" : "—"}</td>
                <td className="px-4 py-3 text-slate-400 text-xs">{r.ip_address || "—"}</td>
                <td className="px-4 py-3 text-slate-400 text-xs max-w-md truncate">
                  {r.details ? JSON.stringify(r.details) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
