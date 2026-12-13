import type { AccessRole } from "@/types/kalora";

const isBackendLiveEnabled = () => process.env.NEXT_PUBLIC_KALORA_SSE === "true";

export interface AuthUser {
  id: string;
  tenantId: string;
  email: string;
  name: string;
  role: AccessRole;
}

export interface AuthSession {
  user: AuthUser;
  mode: "BACKEND_API" | "DEMO_LOCAL";
}

export interface DemoAccountPreset {
  id: string;
  tenantId: string;
  email: string;
  password: string;
  name: string;
  role: AccessRole;
  description: string;
}

export const DEMO_ACCOUNTS: DemoAccountPreset[] = [
  {
    id: "USR-OP01",
    tenantId: "ROBRIES-SBY-01",
    email: "operator@kalora.id",
    password: "KaloraOperator!2026",
    name: "Rama Wijaya",
    role: "OPERATOR",
    description: "Lantai produksi · QC & scan QR batch",
  },
  {
    id: "USR-TEK01",
    tenantId: "ROBRIES-SBY-01",
    email: "teknisi@kalora.id",
    password: "KaloraTeknisi!2026",
    name: "Budi Santoso",
    role: "TECHNICIAN",
    description: "Maintenance probe Type-K & gateway ESP32",
  },
  {
    id: "USR-SUP01",
    tenantId: "ROBRIES-SBY-01",
    email: "supervisor@kalora.id",
    password: "KaloraSupervisor!2026",
    name: "Hadi Akram",
    role: "SUPERVISOR",
    description: "Analisis 3D Twin, SEC & persetujuan batch",
  },
  {
    id: "USR-AUD01",
    tenantId: "ROBRIES-SBY-01",
    email: "auditor@kalora.id",
    password: "KaloraAuditor!2026",
    name: "Tim Audit ESG",
    role: "AUDITOR",
    description: "Audit trail append-only & QR Carbon Passport",
  },
];

const SESSION_STORAGE_KEY = "kalora-auth-session-v1";
const API_BASE = (process.env.NEXT_PUBLIC_KALORA_API_URL ?? "/api/kalora").replace(/\/+$/, "");

function persistLocalSession(session: AuthSession | null) {
  if (typeof window === "undefined") return;
  try {
    if (!session) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage quota / private mode restriction
  }
}

export function readLocalSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (parsed?.user?.email && parsed?.user?.role) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function authenticateDemoAccount(email: string, password: string): AuthSession | null {
  const normalized = email.trim().toLowerCase();
  const match = DEMO_ACCOUNTS.find(
    (acc) => acc.email.toLowerCase() === normalized && acc.password === password
  );
  if (!match) return null;
  return {
    mode: "DEMO_LOCAL",
    user: {
      id: match.id,
      tenantId: match.tenantId,
      email: match.email,
      name: match.name,
      role: match.role,
    },
  };
}

export async function loginKalora(
  email: string,
  password: string,
  rememberMe: boolean
): Promise<AuthSession> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    throw new Error("Email dan kata sandi wajib diisi.");
  }

  if (isBackendLiveEnabled()) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email: cleanEmail, password, rememberMe }),
    });
    if (!res.ok) {
      const errData = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(errData?.error || "Email atau kata sandi salah.");
    }
    const data = (await res.json()) as { user: AuthUser };
    const session: AuthSession = { user: data.user, mode: "BACKEND_API" };
    persistLocalSession(session);
    return session;
  }

  const demoSession = authenticateDemoAccount(cleanEmail, password);
  if (!demoSession) {
    throw new Error("Email atau kata sandi tidak cocok dengan akun demo.");
  }
  persistLocalSession(demoSession);
  return demoSession;
}

export async function registerKalora(
  name: string,
  email: string,
  password: string,
  role: AccessRole
): Promise<AuthSession> {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanName || !cleanEmail.includes("@") || password.length < 8) {
    throw new Error("Nama, email valid, dan kata sandi minimal 8 karakter wajib diisi.");
  }

  if (isBackendLiveEnabled()) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ name: cleanName, email: cleanEmail, password, role }),
    });
    if (!res.ok) {
      const errData = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(errData?.error || "Pendaftaran akun gagal.");
    }
    const data = (await res.json()) as { user: AuthUser };
    const session: AuthSession = { user: data.user, mode: "BACKEND_API" };
    persistLocalSession(session);
    return session;
  }

  const localSession: AuthSession = {
    mode: "DEMO_LOCAL",
    user: {
      id: `USR-LOCAL-${Date.now().toString(36).slice(-4).toUpperCase()}`,
      tenantId: "ROBRIES-SBY-01",
      email: cleanEmail,
      name: cleanName,
      role,
    },
  };
  persistLocalSession(localSession);
  return localSession;
}

export async function restoreSession(): Promise<AuthSession | null> {
  if (isBackendLiveEnabled()) {
    try {
      const res = await fetch(`${API_BASE}/auth/me`, { credentials: "include" });
      if (res.ok) {
        const data = (await res.json()) as { user: AuthUser };
        const session: AuthSession = { user: data.user, mode: "BACKEND_API" };
        persistLocalSession(session);
        return session;
      }
      persistLocalSession(null);
      return null;
    } catch {
      return readLocalSession();
    }
  }
  return readLocalSession();
}

export async function logoutKalora(): Promise<void> {
  if (isBackendLiveEnabled()) {
    try {
      await fetch(`${API_BASE}/auth/logout`, { method: "POST", credentials: "include" });
    } catch {
      // Ignore network errors during logout cleanup
    }
  }
  persistLocalSession(null);
}
