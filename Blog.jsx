import React, { useEffect, useState } from "react";
import { request } from "./api-client.js";
import "./blog.css";

const dateFormatters = Object.fromEntries(["id", "en"].map((language) => [
  language,
  new Intl.DateTimeFormat(language, { dateStyle: "long", timeZone: "Asia/Jakarta" }),
]));

function PublishedDate({ value, language }) {
  return <time dateTime={value}>{dateFormatters[language].format(new Date(value))}</time>;
}

function Pagination({ page, pages, language, t }) {
  if (pages < 2) return null;
  const link = (number) => number === 1 ? "/blog" : `/blog?page=${number}`;
  return (
    <nav className="blog-pagination" aria-label={t("Halaman blog")}>
      {page > 1 && <a href={link(page - 1)} rel="prev">{t("Sebelumnya")}</a>}
      <span aria-current="page">{language === "en" ? `Page ${page} of ${pages}` : `Halaman ${page} dari ${pages}`}</span>
      {page < pages && <a href={link(page + 1)} rel="next">{t("Berikutnya")}</a>}
    </nav>
  );
}

export function Blog({ slug, language, t }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const page = new URLSearchParams(location.search).get("page") ?? "1";
    const endpoint = slug ? `/api/posts/${encodeURIComponent(slug)}` : `/api/posts?page=${encodeURIComponent(page)}`;
    request(endpoint)
      .then((value) => {
        if (!active) return;
        setData(value);
        document.title = slug ? `${value.title} — Nayora Tech` : "Blog — Nayora Tech";
      })
      .catch((failure) => {
        if (active) {
          const messages = { 400: "Halaman tidak valid.", 404: slug ? "Artikel tidak ditemukan." : "Halaman tidak ditemukan." };
          setError(messages[failure.status] ?? "Blog tidak dapat dimuat. Silakan coba lagi.");
        }
      });
    return () => { active = false; };
  }, [slug]);

  return (
    <div className="blog-page">
      <div className="container">
        {slug ? <a className="blog-back" href="/blog">{t("Kembali ke blog")}</a> : (
          <header className="blog-heading">
            <h1>{t("Blog Nayora")}</h1>
            <p>{t("Catatan tentang website, konten, dan penggunaan AI untuk bisnis.")}</p>
          </header>
        )}
        {error && <p role="alert">{t(error)} <a className="blog-back" href="/blog">{t("Buka daftar artikel")}</a></p>}
        {!data && !error && <p role="status">{t("Memuat artikel…")}</p>}
        {data && slug && (
          <article className="blog-article">
            <PublishedDate value={data.published_at} language={language} />
            <h1>{data.title}</h1>
            <p className="article-excerpt">{data.excerpt}</p>
            {data.cover_url && (
              <figure className="blog-cover">
                <img src={data.cover_url} alt={data.cover_alt} width={1120} height={630} />
                {data.cover_credit && (
                  <figcaption>{t("Foto")}: {data.cover_source ? (
                    <a href={data.cover_source} target="_blank" rel="noopener noreferrer">{data.cover_credit}</a>
                  ) : data.cover_credit}</figcaption>
                )}
              </figure>
            )}
            <div className="article-body">
              {data.body.split(/\r?\n\s*\r?\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            </div>
          </article>
        )}
        {data && !slug && (
          <>
            {data.posts.length === 0 && <p className="blog-empty">{t("Belum ada artikel yang terbit.")}</p>}
            <div className="blog-list">
              {data.posts.map((post) => (
                <article key={post.slug}>
                  {post.cover_url && <img className="blog-card-photo" src={post.cover_url} alt={post.cover_alt} width={560} height={350} loading="lazy" />}
                  <PublishedDate value={post.published_at} language={language} />
                  <h2><a href={`/blog/${post.slug}`}>{post.title}</a></h2>
                  <p>{post.excerpt}</p>
                </article>
              ))}
            </div>
            <Pagination page={data.page} pages={data.pages} language={language} t={t} />
          </>
        )}
      </div>
    </div>
  );
}
