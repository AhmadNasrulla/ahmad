// Root resolves to /login or /backups via proxy.ts; this page is only ever
// rendered for the brief flash before the redirect fires.
import { Loader2 } from "./components/icons";

export default function RootPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
    </div>
  );
}
