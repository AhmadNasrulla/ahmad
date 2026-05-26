import { ShieldCheck } from "./icons";

export function Brand({ subtitle }: { subtitle?: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 ring-1 ring-blue-400/30">
        <ShieldCheck className="h-5 w-5 text-blue-300" />
      </div>
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">Quick Safa</p>
        <h1 className="text-base font-semibold text-slate-100">Secure Admin {subtitle ? <span className="text-slate-400">· {subtitle}</span> : null}</h1>
      </div>
    </div>
  );
}
