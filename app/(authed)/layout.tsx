"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { adminApi } from "../lib/api";
import { Brand } from "../components/Brand";
import { Database, LogOut, ScrollText } from "../components/icons";

export default function AuthedLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<{ full_name: string; email: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    adminApi.me().then((u) => { if (!cancelled) setUser(u); }).catch(() => router.replace("/login"));
    return () => { cancelled = true; };
  }, [router]);

  const logout = async () => {
    try { await adminApi.logout(); } catch {}
    router.replace("/login");
  };

  const links = [
    { href: "/backups", label: "Backups", icon: Database },
    { href: "/audit", label: "Audit log", icon: ScrollText },
  ];

  return (
    <div className="min-h-screen flex">
      <aside className="hidden sm:flex w-64 flex-col border-r border-slate-800/80 bg-slate-950/80 backdrop-blur">
        <div className="px-5 py-5 border-b border-slate-800/80">
          <Brand subtitle="Backups" />
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {links.map((l) => {
            const Icon = l.icon;
            const active = pathname === l.href || pathname?.startsWith(l.href + "/");
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
                  active
                    ? "bg-blue-500/15 text-blue-200 ring-1 ring-inset ring-blue-400/30"
                    : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-slate-800/80 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-200">{user?.full_name || "—"}</p>
              <p className="truncate text-[11px] text-slate-500">{user?.email || "—"}</p>
            </div>
            <button
              onClick={logout}
              title="Sign out"
              className="rounded-md p-1.5 text-slate-400 hover:bg-red-500/10 hover:text-red-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0 bg-slate-950">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8">{children}</div>
      </main>
    </div>
  );
}
