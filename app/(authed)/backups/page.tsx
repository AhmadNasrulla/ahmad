"use client";

import { useEffect, useMemo, useState } from "react";
import { adminApi, ApiError, type BackupRow } from "../../lib/api";
import {
  AlertTriangle, CheckCircle2, Cloud, Database, Download, Loader2,
  Play, RotateCcw, Server, Clock,
} from "../../components/icons";
import { ActionOtpModal } from "./components/ActionOtpModal";
import { RestoreResultModal, type RestoreResult } from "./components/RestoreResultModal";

function bytes(n: number | null) {
  if (!n) return "—";
  const u = ["B", "KB", "MB", "GB"]; let v = n; let i = 0;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(1)} ${u[i]}`;
}

function rel(iso: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString();
}

function StatusBadge({ row }: { row: BackupRow }) {
  if (row.status === "success") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-300 px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ring-emerald-400/20">
        <CheckCircle2 className="h-3 w-3" /> success
      </span>
    );
  }
  if (row.status === "failed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 text-red-300 px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ring-red-400/20">
        <AlertTriangle className="h-3 w-3" /> failed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-300 px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ring-amber-400/20">
      <Loader2 className="h-3 w-3 animate-spin" /> {row.status}
    </span>
  );
}

export default function BackupsPage() {
  const [rows, setRows] = useState<BackupRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [otpModal, setOtpModal] = useState<{ id: string; action: "download" | "restore"; filename: string } | null>(null);
  const [restoreResult, setRestoreResult] = useState<RestoreResult | null>(null);
  const [restoreBusyId, setRestoreBusyId] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    try {
      const data = await adminApi.listBackups();
      setRows(data);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not load backups");
    }
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 15000); // refresh every 15s
    return () => clearInterval(t);
  }, []);

  const lastFailure = useMemo(() => rows?.find((r) => r.status === "failed") ?? null, [rows]);
  const lastSuccess = useMemo(() => rows?.find((r) => r.status === "success") ?? null, [rows]);

  const runBackup = async () => {
    setRunning(true);
    try {
      await adminApi.runBackup();
      // Optimistic: the row appears once the script finishes. Re-poll a few times.
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to start backup");
    } finally {
      setRunning(false);
    }
  };

  const refresh = async () => {
    setRefreshing(true);
    try { await load(); } finally { setRefreshing(false); }
  };

  const onActionConfirmed = async (
    action: "download" | "restore",
    id: string,
    actionToken: string,
    filename: string,
  ) => {
    if (action === "download") {
      // Use a one-shot fetch so the X-Action-Token header is included.
      try {
        const res = await fetch(adminApi.downloadBackupUrl(id), {
          credentials: "include",
          headers: { "X-Action-Token": actionToken },
        });
        if (!res.ok) throw new Error(`Download failed (${res.status})`);
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = filename; document.body.appendChild(a); a.click();
        a.remove(); URL.revokeObjectURL(url);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Download failed");
      }
      return;
    }
    // Restore
    setRestoreBusyId(id);
    try {
      const result = await adminApi.restore(id, actionToken);
      setRestoreResult({
        success: !!result.success,
        filename,
        returncode: result.returncode,
        stdout: result.stdout,
        stderr: result.stderr,
      });
      await load();
    } catch (e) {
      setRestoreResult({
        success: false,
        filename,
        stderr: e instanceof ApiError ? e.message : "Restore failed",
      });
    } finally {
      setRestoreBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-100">Database Backups</h1>
          <p className="mt-1 text-sm text-slate-400">
            Encrypted nightly snapshots of the production database. Three most recent are kept on EC2 and Google Drive.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={refresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
          >
            <RotateCcw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
          <button
            onClick={runBackup}
            disabled={running}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-blue-900/40 hover:bg-blue-500 disabled:opacity-50"
          >
            {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            {running ? "Starting…" : "Run backup now"}
          </button>
        </div>
      </header>

      {/* Status callouts */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat
          tone={lastSuccess ? "ok" : "warn"}
          icon={<CheckCircle2 className="h-4 w-4" />}
          title="Last successful backup"
          value={lastSuccess ? rel(lastSuccess.completed_at || lastSuccess.created_at) : "Never"}
          sub={lastSuccess?.filename ?? ""}
        />
        <Stat
          tone={lastFailure ? "danger" : "ok"}
          icon={<AlertTriangle className="h-4 w-4" />}
          title="Last failure"
          value={lastFailure ? rel(lastFailure.completed_at || lastFailure.created_at) : "—"}
          sub={lastFailure?.error_message?.slice(0, 110) ?? "No recent failures."}
        />
      </div>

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
              <th className="px-4 py-3 text-left font-medium">File</th>
              <th className="px-4 py-3 text-left font-medium">Size</th>
              <th className="px-4 py-3 text-left font-medium">Status</th>
              <th className="px-4 py-3 text-left font-medium">Locations</th>
              <th className="px-4 py-3 text-left font-medium">Trigger</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {rows === null && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                <Loader2 className="h-5 w-5 animate-spin inline-block" />
              </td></tr>
            )}
            {rows && rows.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                No backups recorded yet. Run one with the button above, or wait for the nightly cron.
              </td></tr>
            )}
            {rows?.map((r) => (
              <tr key={r.id} className="hover:bg-slate-900/40">
                <td className="px-4 py-3 text-slate-300 whitespace-nowrap">
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-slate-500" />
                    {rel(r.completed_at || r.created_at)}
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-[12px] text-slate-200">{r.filename}</td>
                <td className="px-4 py-3 text-slate-300">{bytes(r.file_size_bytes)}</td>
                <td className="px-4 py-3"><StatusBadge row={r} /></td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Pill ok={r.stored_on_ec2 && r.on_disk_now} icon={<Server className="h-3 w-3" />} label="EC2" />
                    <Pill ok={r.stored_on_gdrive} icon={<Cloud className="h-3 w-3" />} label="Drive" />
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-400 text-xs uppercase tracking-wider">{r.trigger_type}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      disabled={!r.on_disk_now || r.status !== "success"}
                      onClick={() => setOtpModal({ id: r.id, action: "download", filename: r.filename })}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900/60 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
                      title={r.on_disk_now ? "Download encrypted file" : "File no longer present on EC2"}
                    >
                      <Download className="h-3 w-3" /> Download
                    </button>
                    <button
                      disabled={!r.on_disk_now || r.status !== "success" || restoreBusyId === r.id}
                      onClick={() => setOtpModal({ id: r.id, action: "restore", filename: r.filename })}
                      className="inline-flex items-center gap-1.5 rounded-md border border-red-500/40 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-medium text-red-200 hover:bg-red-500/20 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {restoreBusyId === r.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Database className="h-3 w-3" />}
                      Restore
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <p className="text-[11px] text-slate-500 leading-relaxed">
        Files are AES-256 encrypted with a passphrase stored only on the EC2 host. Restoring a backup overwrites the
        live database and then runs <code className="text-slate-400">alembic upgrade head</code> so the schema matches the
        currently deployed code.
      </p>

      {otpModal && (
        <ActionOtpModal
          backupId={otpModal.id}
          action={otpModal.action}
          filename={otpModal.filename}
          onClose={() => setOtpModal(null)}
          onConfirmed={(token) => {
            const action = otpModal.action;
            const id = otpModal.id;
            const filename = otpModal.filename;
            setOtpModal(null);
            void onActionConfirmed(action, id, token, filename);
          }}
        />
      )}

      {restoreResult && (
        <RestoreResultModal result={restoreResult} onClose={() => setRestoreResult(null)} />
      )}
    </div>
  );
}

function Stat({
  tone, icon, title, value, sub,
}: {
  tone: "ok" | "warn" | "danger";
  icon: React.ReactNode;
  title: string;
  value: string;
  sub: string;
}) {
  const toneCls = {
    ok: "border-emerald-500/30 bg-emerald-500/5 text-emerald-200",
    warn: "border-amber-500/30 bg-amber-500/5 text-amber-200",
    danger: "border-red-500/40 bg-red-500/10 text-red-200",
  }[tone];
  return (
    <div className={`rounded-2xl border p-4 ${toneCls}`}>
      <div className="flex items-center gap-2 text-xs uppercase tracking-wider opacity-80">
        {icon}
        {title}
      </div>
      <div className="mt-1 text-base font-semibold text-slate-100">{value}</div>
      <div className="text-xs text-slate-400 mt-0.5 truncate">{sub}</div>
    </div>
  );
}

function Pill({ ok, icon, label }: { ok: boolean; icon: React.ReactNode; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset ${
      ok ? "bg-emerald-500/15 text-emerald-300 ring-emerald-400/20"
         : "bg-slate-700/40 text-slate-400 ring-slate-600/40"
    }`}>
      {icon}{label}
    </span>
  );
}
