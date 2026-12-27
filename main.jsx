import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import logo from "./assets/nayora-tech-logo.jpeg";
import heroVideo from "./assets/nayora-hero.mp4?no-inline";
import heroPoster from "./assets/nayora-hero-poster.jpeg";
import nayoraIcon from "./assets/nayora-icon.svg?no-inline";
import instagramGlyph from "./assets/instagram-glyph.svg";
import { Blog } from "./Blog.jsx";
import { Teams } from "./Teams.jsx";
import { Admin, AdminLogin } from "./Admin.jsx";
import { SiteEditor } from "./SiteEditor.jsx";
import { AdminWorkspace } from "./AdminWorkspace.jsx";
import { ThemeToggle, useTheme } from "./ThemeToggle.jsx";
import "./styles.css";
import "./theme.css";
import { request } from "./api-client.js";
import { productHeadingKey, siteSettings, whatsappDigits } from "./site-content.js";
import { applyTypography } from "./typography.js";
import { LanguageSelect, useLanguage } from "./language.jsx";

function Header({ themeControl, languageControl, t, setting, teams }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header className={scrolled ? "site-header is-scrolled" : "site-header"}>
      <div className="container header-inner">
        <a className="brand" href="/" aria-label={t("Nayora Tech, beranda")}>
          <img className="brand-icon" src={setting('brandIcon', nayoraIcon)} width={32} height={32} alt="" />
          <span className="brand-wordmark">{t('NAYORA')} <i>{t('Tech')}</i></span>
        </a>
        <nav className={open ? "site-nav is-open" : "site-nav"} onClick={() => setOpen(false)} id="site-nav" aria-label={t("Navigasi utama")}>
          <a href="/#layanan">{t("Layanan")}</a>
          <a href="/#tentang">{t("Tentang")}</a>
          <a href="/teams" aria-current={teams ? "page" : undefined}>{t("Tim")}</a>
          <a href="/#product">{t("Product")}</a>
          <a href="/blog">{t('Blog')}</a>
          <a className="nav-cta" href="/#kontak">{t("Mulai proyek")}</a>
        </nav>
        <div className="header-controls">
          {languageControl}
          {themeControl}
          <button className="menu-toggle" type="button" aria-expanded={open} onClick={() => setOpen(!open)} aria-controls="site-nav" aria-label={open ? t("Tutup menu") : t("Buka menu")}><span></span><span></span></button>
        </div>
      </div>
    </header>
  );
}

function HeroBackground({ setting }) {
  const [motionAllowed, setMotionAllowed] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMotionAllowed(!preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  return (
    <div className="hero-background" aria-hidden="true">
      <img src={setting('heroPoster', heroPoster)} alt="" />
      {motionAllowed && !failed && (
        <video
          src={setting('heroVideo', heroVideo)}
          poster={setting('heroPoster', heroPoster)}
          autoPlay
          muted
          playsInline
          loop
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

function Hero({ t, setting }) {
  return (
    <section className="hero" id="beranda">
      <HeroBackground key={setting("heroVideo", heroVideo)} setting={setting} />
      <div className="hero-grid" aria-hidden="true"></div>
      <div className="container hero-inner">
        <div className="hero-layout">
          <div className="hero-copy">
            <p className="kicker">{t("Partner digital untuk UMKM")}</p>
            <h1>{t("Ide baik layak tampil")} <strong>{t("meyakinkan.")}</strong></h1>
            <div className="hero-bottom">
              <p>{t("Kami merancang website dan solusi AI yang membuat bisnis lokal lebih mudah ditemukan, dipercaya, dan dijalankan.")}</p>
              <div className="hero-actions"><a className="button button-primary" href={setting('heroPrimary')}>{t("Ceritakan kebutuhanmu")}</a><a className="button button-ghost" href={setting('heroSecondary')}>{t("Lihat product")}</a></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Services({ t, setting }) {
  return (
    <section className="intro section" id="layanan">
      <div className="container">
        <div className="section-label reveal"><span>01</span>{" "}{t("Yang kami kerjakan")}</div>
        <div className="intro-heading reveal"><h2>{t("Bukan sekadar terlihat digital.")} <em>{t("Terasa lebih siap.")}</em></h2><p>{t("Setiap solusi dimulai dari masalah nyata: bagaimana pelanggan menemukan Anda, memahami penawaran Anda, dan mengambil keputusan dengan percaya diri.")}</p></div>
        <div className="service-list">
          <article className="service-item reveal"><span className="ui-icon icon-browser" aria-hidden="true" /><div><p className="service-type">{t('Design & Development')}</p><h3>{t("Website bisnis")}</h3></div><p>{t("Website cepat, responsif, dan punya arah visual yang kuat—dirancang untuk menjelaskan nilai bisnis Anda tanpa bertele-tele.")}</p><a href={setting('webService')}>{t("Diskusikan website")}</a></article>
          <article className="service-item reveal"><span className="ui-icon icon-document" aria-hidden="true" /><div><p className="service-type">{t('AI Enablement')}</p><h3>{t("Prompt & alur kerja AI")}</h3></div><p>{t("Prompt siap pakai dan alur kerja sederhana untuk membantu tim kecil membuat konten, merapikan ide, dan bekerja lebih efisien.")}</p><a href={setting('promptService')} target="_blank" rel="noopener noreferrer">{t("Jelajahi produk")}</a></article>
        </div>
      </div>
    </section>
  );
}

function About({ t, setting }) {
  return (
    <section className="manifesto section" id="tentang">
      <div className="container manifesto-grid">
        <div className="manifesto-brand reveal"><img src={setting('aboutLogo', logo)} alt={t("Identitas visual Nayora Tech")} /></div>
        <div className="manifesto-copy reveal">
          <div className="section-label section-label-light"><span>02</span>{" "}{t("Cara kami berpikir")}</div>
          <h2>{t("Teknologi seharusnya membuka peluang, bukan menambah kerumitan.")}</h2>
          <p>{t("Nayora Tech hadir untuk membantu bisnis Indonesia melangkah ke dunia digital dengan cara yang masuk akal. Kami menyederhanakan teknologi menjadi alat yang relevan, mudah digunakan, dan siap tumbuh bersama bisnis Anda.")}</p>
          <div className="principles"><div><strong>{t("Jelas")}</strong><span>{t("Komunikasi tanpa jargon.")}</span></div><div><strong>{t("Relevan")}</strong><span>{t("Dibuat sesuai kebutuhan.")}</span></div><div><strong>{t("Bertumbuh")}</strong><span>{t("Fleksibel untuk langkah berikutnya.")}</span></div></div>
        </div>
      </div>
    </section>
  );
}

function Product({ t, setting }) {
  return (
    <section className="work section" id="product">
      <div className="container">
        <div className="section-label reveal">{t("Product")}</div>
        <div className="work-heading reveal">
          <h2>{t(productHeadingKey)}</h2>
          <p>{t("Lihat contoh website yang dibuat Nayora dan temukan prompt siap pakai untuk membuat konten bisnis.")}</p>
        </div>
        <article className="product-card reveal" id="product-website">
          <div className="product-sample">
            <span className="ui-icon icon-browser" aria-hidden="true" />
            <p>{t("Contoh website buatan Nayora")}</p>
            <span className="project-domain">{t('mastertesisindonesia.com')}</span>
          </div>
          <div className="work-meta">
            <span>{t("Jasa pembuatan website")}</span>
            <h3>{t('Master Tesis Indonesia')}</h3>
            <p>{t("Website yang memperkenalkan layanan Master Tesis Indonesia dan memudahkan pengunjung menghubungi tim mereka.")}</p>
            <a className="button button-primary product-link" href={setting('webProject')} target="_blank" rel="noopener noreferrer">{t("Kunjungi website")}</a>
          </div>
        </article>
        <div className="product-card reveal" id="product-prompts">
          <div className="product-sample">
            <span className="ui-icon icon-document" aria-hidden="true" />
            <p>{t("Contoh prompt")}</p>
            <blockquote>{t("Buat tiga ide konten Instagram untuk kedai kopi lokal. Untuk tiap ide, sertakan konsep foto dan satu kalimat pembuka.")}</blockquote>
          </div>
          <div className="work-meta">
            <h3>{t("Koleksi Prompt Nayora")}</h3>
            <p>{t("Instruksi yang bisa langsung dipakai dan disesuaikan dengan produk, pelanggan, dan gaya bahasa bisnis Anda.")}</p>
            <a className="button button-primary product-link" href={setting('promptProduct')} target="_blank" rel="noopener noreferrer">{t("Lihat koleksi prompt")}</a>
          </div>
        </div>
      </div>
    </section>
  );
}

const sampleTestimonials = [
  {
    quote: "Sekarang saya bisa kirim satu tautan saat pelanggan tanya layanan kami. Mereka bisa baca dulu sebelum menghubungi kami.",
    role: "Pemilik usaha jasa",
    service: "Website bisnis",
    avatar: "PJ",
  },
  {
    quote: "Prompt-nya membantu saya mulai menulis konten. Drafnya bisa langsung saya sesuaikan dengan gaya bahasa toko.",
    role: "Pengelola toko online",
    service: "Koleksi Prompt Nayora",
    avatar: "TO",
  },
  {
    quote: "Informasi layanan dan cara menghubungi kami sekarang ada di satu halaman. Saya gampang membagikannya saat ada pertanyaan.",
    role: "Pemilik studio kreatif",
    service: "Website bisnis",
    avatar: "SK",
  },
];

function Testimonials({ t }) {
  const track = useRef(null);
  const [active, setActive] = useState(0);

  function updateActive() {
    const { children, scrollLeft } = track.current;
    const step = children[1].offsetLeft - children[0].offsetLeft;
    if (step > 0) setActive(Math.max(0, Math.min(sampleTestimonials.length - 1, Math.round(scrollLeft / step))));
  }

  function goTo(index) {
    const carousel = track.current;
    carousel.scrollTo({
      left: carousel.children[index].offsetLeft - carousel.children[0].offsetLeft,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }

  return (
    <section className="testimonials section" id="testimoni" aria-labelledby="testimonials-title">
      <div className="container">
        <div className="testimonials-heading reveal">
          <h2 id="testimonials-title">{t("Testimoni")}</h2>
          <p>{t("Beberapa ilustrasi pengalaman klien")}</p>
        </div>
        <div
          id="testimonials-track"
          className="testimonials-track reveal"
          ref={track}
          onScroll={updateActive}
          tabIndex={0}
          role="region"
          aria-label={t("Daftar testimoni")}
        >
          {sampleTestimonials.map(({ quote, role, service, avatar }) => (
            <figure className="testimonial-card" key={role}>
              <blockquote><p>“{t(quote)}”</p></blockquote>
              <figcaption>
                <span className="testimonial-avatar" aria-hidden="true">{avatar}</span>
                <div className="testimonial-attribution">
                  <strong>{t(role)}</strong>
                  <span>{t(service)}</span>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="testimonial-dots" role="group" aria-label={t("Pilih testimoni")}>
          {sampleTestimonials.map(({ role }, index) => (
            <button
              key={role}
              type="button"
              aria-label={`${t("Tampilkan testimoni")} ${index + 1}`}
              aria-controls="testimonials-track"
              aria-current={active === index ? "true" : undefined}
              onClick={() => goTo(index)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function Contact({ t, setting }) {
  const address = setting("companyAddress");
  const whatsapp = setting("companyWhatsApp");
  const maps = setting("companyMap") || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

  return (
    <section className="contact section" id="kontak">
      <div className="container contact-grid reveal">
        <div className="section-label section-label-light"><span>04</span>{" "}{t("Mulai percakapan")}</div>
        <div>
          <h2>{t("Punya ide?")}<br /><em>{t("Mari wujudkan.")}</em></h2>
          <address className="contact-address">
            <strong>{t("Alamat perusahaan")}</strong>
            <span>{address}</span>
            <a href={maps} target="_blank" rel="noopener noreferrer">{t("Buka di Google Maps")}</a>
          </address>
        </div>
        <div className="contact-copy">
          <p>{t("Ceritakan tentang bisnis, tantangan, atau ide yang sedang Anda pikirkan. Kami akan membantu menentukan langkah digital yang paling masuk akal.")}</p>
          <div className="contact-actions">
            <a className="button button-primary" href={`https://wa.me/${whatsappDigits(whatsapp)}`} target="_blank" rel="noopener noreferrer">
              {t("Chat via WhatsApp")}
            </a>
            <a className="button button-ghost" href={setting("contact")} target="_blank" rel="noopener noreferrer">{t("Hubungi Nayora Tech")}</a>
          </div>
          <p className="contact-number">{whatsapp}</p>
        </div>
      </div>
    </section>
  );
}

function Footer({ t, setting }) {
  return (
    <footer className="site-footer" id="footer">
      <div className="container footer-main"><a className="brand" href="/#beranda" aria-label={t("Nayora Tech, kembali ke atas")}><img className="brand-icon" src={setting('brandIcon', nayoraIcon)} width={36} height={36} alt="" /><span className="brand-wordmark">{t('NAYORA')} <i>{t('Tech')}</i></span></a><p>{t('Innovate')} <span>•</span> {t('Grow')} <span>•</span> {t('Prosper')}</p><div className="footer-links"><a href="/#layanan">{t("Layanan")}</a><a href="/#tentang">{t("Tentang")}</a><a href="/#product">{t("Product")}</a><a href="/blog">{t('Blog')}</a><a className="footer-instagram" href={setting('instagram')} target="_blank" rel="noopener noreferrer" aria-label="Instagram Nayora Tech"><img src={instagramGlyph} width={20} height={20} alt="" /></a></div></div>
      <div className="container footer-bottom"><span>© <span id="current-year">{new Date().getFullYear()}</span> Nayora Tech</span></div>
    </footer>
  );
}

function App() {
  const theme = useTheme();
  const path = location.pathname.replace(/\/$/, "");
  const blog = path === "/blog" || path.startsWith("/blog/");
  const teams = path === "/teams";
  const admin = path === "/admin" || path === "/admin/login";
  const selectedTab = new URLSearchParams(location.search).get("tab");
  const adminSection = ["site", "typography", "generator"].includes(selectedTab) ? selectedTab : "articles";
  const [content, setContent] = useState(null);
  const { language, changeLanguage, t } = useLanguage(admin, admin ? null : content);
  const typographyPage = admin ? "admin" : blog ? "blog" : teams ? "teams" : "home";
  const setting = (key, fallback = siteSettings[key][2]) => content?.settings?.[key] ?? fallback;

  useEffect(() => {
    let active = true;
    request("/api/site-content").then((value) => {
      if (active) setContent(value);
    }).catch(() => {
      // Bundled defaults keep the public site available when the API is offline.
    });
    return () => { active = false; };
  }, []);

  useLayoutEffect(() => {
    applyTypography(document.documentElement, content?.typography, typographyPage);
  }, [content, typographyPage]);

  function updateSavedTypography(typography) {
    setContent((current) => ({ ...current, typography }));
  }
  const themeControl = <ThemeToggle {...theme} t={t} />;

  useEffect(() => {
    if (teams) document.title = `${t("Tim Nayora")} — Nayora Tech`;
  }, [teams, language, content]);

  useEffect(() => {
    if (!path) {
      document.title = language === "en"
        ? "Nayora Tech — Digital Partner for Local Businesses"
        : "Nayora Tech — Digital Partner untuk Bisnis Lokal";
    }
  }, [language, path]);

  useEffect(() => {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });

    document.querySelectorAll(".reveal").forEach((element) => {
      element.classList.add("will-reveal");
      observer.observe(element);
    });

    return () => observer.disconnect();
  }, []);

  if (path === "/admin/login") return <AdminLogin themeControl={themeControl} />;
  if (path === "/admin") {
    return (
      <AdminWorkspace section={adminSection} themeControl={themeControl}>
        {adminSection === "site" || adminSection === "typography" ? (
          <SiteEditor onSavedTypography={updateSavedTypography} typographyOnly={adminSection === "typography"} />
        ) : <Admin generator={adminSection === "generator"} />}
      </AdminWorkspace>
    );
  }

  return (
    <>
      <a className="skip-link" href="#konten">{t("Lewati ke konten")}</a>
      <Header setting={setting} themeControl={themeControl} languageControl={!admin && <LanguageSelect language={language} onChange={changeLanguage} />} t={t} teams={teams} />
      <main id="konten">
        {blog ? <Blog slug={path.slice(6)} language={language} t={t} /> : teams ? (
          <Teams
            t={t}
            language={language}
            contactUrl={setting("contact")}
            setting={setting}
          />
        ) : (
          <>
            <Hero t={t} setting={setting} />
            <Services t={t} setting={setting} />
            <About t={t} setting={setting} />
            <Product t={t} setting={setting} />
            <Testimonials t={t} />
            <Contact t={t} setting={setting} />
          </>
        )}
      </main>
      <Footer t={t} setting={setting} />
    </>
  );
}

createRoot(document.getElementById("root")).render(<App />);
