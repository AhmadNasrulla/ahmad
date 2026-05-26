// Thin fetch wrapper for the admin API. All endpoints sit under /api/admin
// on the FastAPI backend. Every non-GET request is required to send the
// `X-Admin-CSRF` header that we read from the `admin_csrf` cookie set during
// login.

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE?.replace(/\/$/, "") ||
  "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  payload: unknown;
  constructor(message: string, status: number, payload: unknown) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(new RegExp("(^|; )" + name + "=([^;]*)"));
  return m ? decodeURIComponent(m[2]) : null;
}

type RequestOpts = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  // When set, also sends X-Action-Token header for step-up endpoints.
  actionToken?: string;
};

export async function api<T = unknown>(path: string, opts: RequestOpts = {}): Promise<T> {
  const method = (opts.method || "GET").toUpperCase();
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(opts.headers || {}),
  };
  if (opts.body !== undefined && !(opts.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  if (method !== "GET" && method !== "HEAD") {
    const csrf = readCookie("admin_csrf");
    if (csrf) headers["X-Admin-CSRF"] = csrf;
  }
  if (opts.actionToken) {
    headers["X-Action-Token"] = opts.actionToken;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: "include",
    headers,
    body:
      opts.body === undefined
        ? undefined
        : opts.body instanceof FormData
        ? opts.body
        : JSON.stringify(opts.body),
  });

  if (!res.ok) {
    let payload: unknown = null;
    try {
      payload = await res.json();
    } catch {
      payload = await res.text().catch(() => null);
    }
    const detail =
      (payload && typeof payload === "object" && "detail" in payload && typeof (payload as { detail: unknown }).detail === "string")
        ? (payload as { detail: string }).detail
        : `Request failed (${res.status})`;
    throw new ApiError(detail, res.status, payload);
  }

  if (res.status === 204) return null as T;
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) return res.json();
  return (await res.blob()) as unknown as T;
}

// Convenience wrappers used in the app
export const adminApi = {
  login: (email: string, password: string) =>
    api<{ requires_otp: boolean; otp_lifetime_seconds: number; csrf_token: string }>(
      "/api/admin/auth/login",
      { method: "POST", body: { email, password } },
    ),
  verifyLoginOtp: (code: string) =>
    api<{ user: { id: string; email: string; full_name: string; role: string } }>(
      "/api/admin/auth/verify-login-otp",
      { method: "POST", body: { code } },
    ),
  logout: () => api("/api/admin/auth/logout", { method: "POST" }),
  me: () => api<{ id: string; email: string; full_name: string; role: string }>("/api/admin/auth/me"),

  listBackups: () => api<BackupRow[]>("/api/admin/backups"),
  runBackup: () => api<{ pid: number; started_at: string }>("/api/admin/backups/run", { method: "POST" }),

  requestActionOtp: (id: string, action: "download" | "restore") =>
    api<{ otp_lifetime_seconds: number; delivered_to: string }>(
      `/api/admin/backups/${id}/request-otp`,
      { method: "POST", body: { action } },
    ),
  verifyActionOtp: (id: string, code: string) =>
    api<{ action: "download" | "restore"; action_token: string; expires_in_seconds: number }>(
      `/api/admin/backups/${id}/verify-otp`,
      { method: "POST", body: { code } },
    ),

  // Download is a binary fetch — return the blob URL the page can attach to <a>.
  downloadBackupUrl: (id: string) => `${API_BASE}/api/admin/backups/${id}/download`,

  restore: (id: string, actionToken: string) =>
    api<{ success: boolean; stdout?: string; stderr?: string; returncode?: number }>(
      `/api/admin/backups/${id}/restore`,
      { method: "POST", actionToken },
    ),

  audit: (limit = 100) => api<AuditRow[]>(`/api/admin/audit?limit=${limit}`),
};

// ── Types echoed from FastAPI schemas ───────────────────────────────────
export type BackupRow = {
  id: string;
  filename: string;
  file_size_bytes: number | null;
  sha256: string | null;
  encrypted: boolean;
  status: "pending" | "running" | "success" | "failed";
  trigger_type: "scheduled" | "manual";
  stored_on_ec2: boolean;
  on_disk_now: boolean;
  stored_on_gdrive: boolean;
  gdrive_remote_path: string | null;
  error_message: string | null;
  duration_seconds: number | null;
  created_at: string | null;
  completed_at: string | null;
};

export type AuditRow = {
  id: string;
  user_id: string | null;
  email_attempted: string | null;
  action: string;
  target_id: string | null;
  success: boolean;
  ip_address: string | null;
  user_agent: string | null;
  details: Record<string, unknown> | null;
  created_at: string | null;
};
