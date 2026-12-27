import React from "react";
import { defaultText, teamProfiles } from "./site-content.js";
import "./teams.css";

const roles = [
  {
    title: "Desain & strategi",
    description: "Merancang struktur, tampilan, dan pesan website agar pelanggan cepat memahami penawaran bisnis Anda.",
  },
  {
    title: "Pengembangan web",
    description: "Menerjemahkan desain menjadi website yang mudah dipakai di HP, tablet, dan komputer.",
  },
  {
    title: "Konten & alur kerja AI",
    description: "Menyusun prompt dan alur kerja yang membantu tim kecil membuat konten sehari-hari.",
  },
];

function firstInitial(name) {
  return Array.from(name.trim())[0]?.toLocaleUpperCase() ?? "N";
}

export function Teams({ t, language, contactUrl, setting }) {
  const ownerTitleKey = "CEO & Pemilik Nayora Tech";
  const ownerName = t("Nama pemilik");
  const ownerTitle = t(ownerTitleKey);
  const ownerInitial = firstInitial(ownerName || (ownerTitle !== defaultText(ownerTitleKey, language) ? ownerTitle : ""));
  return (
    <section className="teams-page" aria-labelledby="teams-title">
      <div className="container">
        <header className="teams-heading">
          <h1 id="teams-title">{t("Tim Nayora")}</h1>
          <p>{t("Desain, pengembangan web, dan konten untuk bisnis yang ingin tumbuh secara digital.")}</p>
        </header>

        <section className="teams-directory" aria-labelledby="teams-directory-title">
          <h2 id="teams-directory-title">{t("Tim proyek")}</h2>
          <article className="teams-owner" aria-labelledby="teams-owner-title">
            <div className="teams-owner-avatar" aria-hidden="true"><span>{ownerInitial}</span></div>
            <div className="teams-owner-caption">
              <p>{t("Kepemimpinan")}</p>
              <h3 id="teams-owner-title">{ownerName || ownerTitle}</h3>
              {ownerName && <span>{ownerTitle}</span>}
            </div>
          </article>
          <div className="teams-profiles">
            {teamProfiles.map(({ name, role, photoKey }) => {
              const displayName = t(name);
              const initial = firstInitial(displayName);
              const photo = setting(photoKey);

              return (
                <article className="teams-profile" key={photoKey} aria-labelledby={photoKey}>
                  {photo ? (
                    <img className="teams-profile-photo" src={photo} width={96} height={96} alt="" loading="lazy" />
                  ) : (
                    <span className="teams-profile-photo teams-initials" aria-hidden="true">{initial}</span>
                  )}
                  <div>
                    <h3 id={photoKey}>{displayName}</h3>
                    <span>{t(role)}</span>
                  </div>
                </article>
              );
            })}
          </div>
          <p className="teams-profile-note">{t("Nama anggota tim selain CEO bersifat ilustratif.")}</p>
        </section>

        <div className="teams-roster" id="teams-roles">
          <div>
            <h2>{t("Peran dalam proyek")}</h2>
            <p>{t("Contoh pembagian peran untuk proyek website dan konten.")}</p>
          </div>
          <ul>
            {roles.map(({ title, description }) => (
              <li key={title}>
                <h3>{t(title)}</h3>
                <p>{t(description)}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="teams-contact" id="teams-contact">
          <h2>{t("Punya proyek untuk didiskusikan?")}</h2>
          <a className="button button-primary" href={contactUrl} target="_blank" rel="noopener noreferrer">{t("Hubungi Nayora Tech")}</a>
        </div>
      </div>
    </section>
  );
}
