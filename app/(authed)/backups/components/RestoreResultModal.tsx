"use client";

import { AlertTriangle, CheckCircle2 } from "../../../components/icons";

export type RestoreResult = {
  success: boolean;
  filename: string;
  returncode?: number;
  stdout?: string;
  stderr?: string;
};

export function RestoreResultModal({ result, onClose }: { result: RestoreResult; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden">
        <div className={`px-5 py-4 border-b ${result.success ? "bg-emerald-500/10 border-emerald-500/30" : "bg-red-500/10 border-red-500/30"}`}>
          <div className="flex items-center gap-2">
            {result.success ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-red-300" />
            )}
            <h3 className={`text-sm font-semibold ${result.success ? "text-emerald-100" : "text-red-100"}`}>
              {result.success ? "Restore completed" : "Restore failed"}
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            From <code className="font-mono">{result.filename}</code>
            {typeof result.returncode === "number" ? <> · exit code {result.returncode}</> : null}
          </p>
        </div>

        <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
          {result.success && (
            <p className="text-sm text-slate-300">
              The database was restored and <code className="font-mono">alembic upgrade head</code> ran successfully.
              You should be able to use the application immediately.
            </p>
          )}

          {result.stdout && (
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-500 mb-1">stdout</p>
              <pre className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-[11px] text-slate-300 whitespace-pre-wrap break-words">{result.stdout}</pre>
            </div>
          )}

          {result.stderr && (
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-500 mb-1">stderr</p>
              <pre className="rounded-lg border border-red-500/30 bg-red-500/5 p-3 text-[11px] text-red-200 whitespace-pre-wrap break-words">{result.stderr}</pre>
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-100"
          >Close</button>
        </div>
      </div>
    </div>
  );
}
