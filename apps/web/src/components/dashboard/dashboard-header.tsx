"use client";

import Image from "next/image";
import type { AuthSession } from "@/lib/auth";

export function Icon({ name, size = 19 }: { name: "overview" | "platen" | "arrow" | "menu" | "close" | "sun" | "moon" | "energy" | "signal" | "settings"; size?: number }) {
  const paths = {
    overview: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    platen: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M12 3v18M3 12h18" /></>,
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    close: <path d="M5 5l14 14M19 5 5 19" />,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
    moon: <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z" />,
    energy: <path d="m13 2-9 11h7l-1 9 10-12h-7l0-8Z" />,
    signal: <path d="M3 16h3.4l2.3-8 3.5 12 2.6-9.2 1.8 5.2H21" />,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2" /></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return <span className="brand"><Image src="/kalora-mark.svg" alt="" width={compact ? 32 : 38} height={compact ? 32 : 38} loading="eager" /><span className="brand-name">kalora<span className="brand-period">.</span></span></span>;
}

type Props = {
  page: string;
  demo: boolean;
  connection: string;
  session: AuthSession;
  onOpenMenu: () => void;
  onToggleDemo: () => void;
  onToggleTheme: () => void;
  onLogout: () => void;
};

export function DashboardHeader({ page, demo, connection, session, onOpenMenu, onToggleDemo, onToggleTheme, onLogout }: Props) {
  return <header className="topbar">
    <button type="button" className="mobile-menu icon-button" aria-label="Buka navigasi" onClick={onOpenMenu}><Icon name="menu" /></button>
    <div className="topbar-brand"><Brand /></div>
    <span className="topbar-page">{page}</span>
    <div className="topbar-right">
      <button type="button" className="topbar-chip demo-toggle" title={demo ? "Sembunyikan contoh" : "Tampilkan contoh simulasi"} aria-label={demo ? "Sembunyikan data simulasi" : "Tampilkan data simulasi"} aria-pressed={demo} onClick={onToggleDemo}>
        <span className={`chip-dot ${demo ? "chip-dot-demo" : ""}`} /><span className="demo-toggle-desktop">{demo ? "Simulasi aktif" : "Tanpa data"}</span><span className="demo-toggle-mobile">{demo ? "Demo" : "Coba demo"}</span>
      </button>
      <button type="button" className="topbar-chip theme-toggle" onClick={onToggleTheme} aria-label="Ganti mode terang atau gelap">
        <span className="theme-light-only"><Icon name="moon" size={18} /><span>Mode gelap</span></span>
        <span className="theme-dark-only"><Icon name="sun" size={18} /><span>Mode terang</span></span>
      </button>
      <span className="topbar-chip connection"><span className="connection-dot" />{connection}</span>
      <details className="account-menu" onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.currentTarget.open = false;
        event.currentTarget.querySelector("summary")?.focus();
      }} onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}>
        <summary className="topbar-chip account-toggle" aria-label="Menu akun pengguna" title={session.user.email}>
          <span className="account-label-desktop">{session.user.name} · {session.user.role}</span>
          <span className="account-label-mobile">Akun</span>
        </summary>
        <div className="account-panel">
          <strong>{session.user.name}</strong>
          <span>{session.user.email}</span>
          <span>{session.user.role}</span>
          <button type="button" className="feature-button" onClick={onLogout}>Keluar</button>
        </div>
      </details>
    </div>
  </header>;
}
