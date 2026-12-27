import React, { useState } from "react";
import icon from "./assets/nayora-icon.svg?no-inline";
import { request } from "./api-client.js";
import "./admin-workspace.css";

const navigation = [
  { label: "Publikasi", links: [
    { id: "articles", href: "/admin", label: "Artikel blog" },
    { id: "generator", href: "/admin?tab=generator", label: "Generator draf" },
  ] },
  { label: "Website", links: [
    { id: "site", href: "/admin?tab=site", label: "Konten website" },
    { id: "typography", href: "/admin?tab=typography", label: "Tipografi" },
  ] },
];

export function AdminWorkspace({ section, themeControl, children }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function logout() {
    setBusy(true);
    setError("");
    try {
      await request("/api/admin/logout", "POST");
      location.replace("/admin/login");
    } catch (failure) {
      if (failure.status === 401) location.replace("/admin/login");
      else setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-workspace">
      <a className="skip-link" href="#admin-main">Lewati ke konten</a>
      <header className="admin-toolbar">
        <a className="admin-brand" href="/admin">
          <img src={icon} width={26} height={26} alt="" />
          <span>Nayora <strong>CMS</strong></span>
        </a>
        <div className="admin-toolbar-actions">
          <a href="/admin?new=1">+ Artikel baru</a>
          <a href="/" target="_blank" rel="noopener noreferrer">Lihat website</a>
          <button type="button" onClick={logout} disabled={busy}>{busy ? "Keluar…" : "Keluar"}</button>
          {themeControl}
        </div>
      </header>
      <aside className="admin-sidebar">
        <nav className="admin-nav" aria-label="Menu CMS">
          {navigation.map(({ label, links }) => (
            <div className="admin-nav-group" key={label}>
              <p>{label}</p>
              {links.map(({ id, href, label: name }) => (
                <a key={id} href={href} aria-current={section === id ? "page" : undefined}>{name}</a>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <main id="admin-main" className="admin-main">
        {error && <p className="admin-feedback" role="alert">{error}</p>}
        {children}
      </main>
    </div>
  );
}
