"use client";

import Image from "next/image";
import { useState } from "react";
import { Eye, EyeOff, Lock, LogIn, Moon, ShieldCheck, Sun, UserPlus } from "lucide-react";
import type { AccessRole } from "@/types/kalora";
import { isBackendLiveEnabled } from "@/lib/kalora-api";
import {
  DEMO_ACCOUNTS,
  loginKalora,
  registerKalora,
  type AuthSession,
  type DemoAccountPreset,
} from "@/lib/auth";

interface LoginScreenProps {
  onSuccess: (session: AuthSession) => void;
  onToggleTheme?: () => void;
}

export function LoginScreen({ onSuccess, onToggleTheme }: LoginScreenProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState(DEMO_ACCOUNTS[2].email);
  const [password, setPassword] = useState(DEMO_ACCOUNTS[2].password);
  const [role, setRole] = useState<AccessRole>("OPERATOR");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const liveBackend = isBackendLiveEnabled();

  function selectDemoPreset(preset: DemoAccountPreset) {
    setMode("login");
    setEmail(preset.email);
    setPassword(preset.password);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const session =
        mode === "login"
          ? await loginKalora(email, password, rememberMe)
          : await registerKalora(name, email, password, role);
      onSuccess(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal masuk ke sistem.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col">
      <header className="flex items-center justify-between px-6 py-4 border-b border-[var(--line)] bg-[var(--topbar-glass)] backdrop-blur-md">
        <span className="brand">
          <Image src="/kalora-mark.svg" alt="" width={36} height={36} loading="eager" />
          <span className="brand-name">
            kalora<span className="brand-period">.</span>
          </span>
        </span>
        <div className="flex items-center gap-2">
          <span className="status-tag status-neutral">
            {liveBackend ? "Mode API Go + PostgreSQL" : "Mode Prototipe & Demo"}
          </span>
          {onToggleTheme && (
            <button
              type="button"
              className="topbar-chip theme-toggle"
              onClick={onToggleTheme}
              aria-label="Ganti mode terang atau gelap"
            >
              <span className="theme-light-only">
                <Moon size={17} />
                <span>Mode gelap</span>
              </span>
              <span className="theme-dark-only">
                <Sun size={17} />
                <span>Mode terang</span>
              </span>
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-4xl grid gap-6 lg:grid-cols-[1.05fr_0.95fr] items-stretch">
          {/* Left: Login / Register Form */}
          <section
            className="panel flex flex-col justify-between gap-5"
            aria-labelledby="kalora-auth-heading"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]">
                  <ShieldCheck className="h-4 w-4" />
                  Akses Lini Produksi · ROBRIES-SBY-01
                </span>
                <div className="p0-segment">
                  <button
                    type="button"
                    className={mode === "login" ? "active" : undefined}
                    onClick={() => {
                      setMode("login");
                      setError(null);
                    }}
                  >
                    Masuk
                  </button>
                  <button
                    type="button"
                    className={mode === "register" ? "active" : undefined}
                    onClick={() => {
                      setMode("register");
                      setEmail("");
                      setPassword("");
                      setError(null);
                    }}
                  >
                    Daftar
                  </button>
                </div>
              </div>

              <h1
                id="kalora-auth-heading"
                className="mt-4 text-2xl font-bold tracking-tight"
              >
                {mode === "login"
                  ? "Masuk ke Pusat Kendali Kalora"
                  : "Buat Akun Operator / Teknisi"}
              </h1>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {mode === "login"
                  ? "Setiap tindakan QC, pemindaian QR batch, dan audit dicatat atas identitas dan peran Anda."
                  : "Registrasi anggota baru untuk tenant ROBRIES-SBY-01."}
              </p>

              <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3.5">
                {mode === "register" && (
                  <>
                    <div>
                      <label htmlFor="auth-name" className="text-xs font-semibold">
                        Nama Lengkap
                      </label>
                      <input
                        id="auth-name"
                        type="text"
                        required
                        className="sim-input"
                        value={name}
                        placeholder="Mis. Rama Wijaya"
                        onChange={(e) => setName(e.target.value)}
                      />
                    </div>
                    <div>
                      <label htmlFor="auth-role" className="text-xs font-semibold">
                        Peran Kerja
                      </label>
                      <select
                        id="auth-role"
                        className="sim-input"
                        value={role}
                        onChange={(e) => setRole(e.target.value as AccessRole)}
                      >
                        <option value="OPERATOR">OPERATOR (Lantai Produksi &amp; QC)</option>
                        <option value="TECHNICIAN">TECHNICIAN (Sensor &amp; Gateway)</option>
                        <option value="SUPERVISOR">SUPERVISOR (Analisis &amp; Persetujuan)</option>
                        <option value="AUDITOR">AUDITOR (Audit Trail &amp; DPP)</option>
                      </select>
                    </div>
                  </>
                )}

                <div>
                  <label htmlFor="auth-email" className="text-xs font-semibold">
                    Email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    className="sim-input"
                    value={email}
                    placeholder="nama@kalora.id"
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="auth-password" className="text-xs font-semibold">
                    Kata Sandi
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete={mode === "login" ? "current-password" : "new-password"}
                      className="sim-input pr-10"
                      value={password}
                      placeholder="Minimal 8 karakter"
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--foreground)] p-1"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {mode === "login" && (
                  <label className="flex items-center gap-2 text-xs text-[var(--muted)] select-none cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    Pertahankan sesi selama 7 hari
                  </label>
                )}

                {error && (
                  <div
                    role="alert"
                    className="rounded-[14px_3px_14px_3px] border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="feature-button mt-1 inline-flex items-center justify-center gap-2"
                >
                  {mode === "login" ? <LogIn size={16} /> : <UserPlus size={16} />}
                  {submitting
                    ? "Memverifikasi..."
                    : mode === "login"
                      ? "Masuk ke Dashboard"
                      : "Daftar & Masuk"}
                </button>
              </form>
            </div>

            <p className="feature-notice flex items-center gap-1.5">
              <Lock size={13} className="shrink-0" />
              Sesi menggunakan HttpOnly JWT cookie saat terhubung ke kalora-be.
            </p>
          </section>

          {/* Right: Quick Demo Role Presets */}
          <aside className="panel flex flex-col justify-between gap-4 bg-[var(--surface-soft)]">
            <div>
              <span className="status-tag status-good">Akun Demo Siap Pakai</span>
              <h2 className="mt-3 text-lg font-semibold">Pilih Peran Uji Cepat</h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Klik salah satu kartu peran untuk mengisi email &amp; kata sandi akun demo yang
                sinkron dengan seeder backend `kalora-be`.
              </p>

              <div className="mt-4 flex flex-col gap-2.5">
                {DEMO_ACCOUNTS.map((preset) => {
                  const active =
                    mode === "login" &&
                    email.trim().toLowerCase() === preset.email.toLowerCase();
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => selectDemoPreset(preset)}
                      className={`text-left rounded-[18px_4px_18px_4px] border p-3.5 transition ${
                        active
                          ? "border-[var(--accent)] bg-[var(--surface-solid)] ring-1 ring-[var(--accent)]"
                          : "border-[var(--line)] bg-[var(--surface-solid)] hover:border-[var(--accent)]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-sm">{preset.name}</strong>
                        <span className="status-tag status-neutral">{preset.role}</span>
                      </div>
                      <div className="mt-1 text-xs font-mono text-[var(--muted)]">
                        {preset.email}
                      </div>
                      <div className="mt-1 text-xs text-[var(--muted)]">
                        {preset.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="feature-notice">
              Di produksi, akun demo dinonaktifkan otomatis (`SEED_DEMO=false`) dan wajib
              autentikasi JWT + Argon2id.
            </p>
          </aside>
        </div>
      </main>
    </div>
  );
}
