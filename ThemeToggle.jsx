import React, { useEffect, useId, useLayoutEffect, useState } from "react";

const storageKey = "nayora-theme";
const query = "(prefers-color-scheme: dark)";

function readPreference() {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved === "light" || saved === "dark" ? saved : null;
  } catch {
    return null;
  }
}

export function useTheme() {
  const [preference, setPreference] = useState(readPreference);
  const [systemDark, setSystemDark] = useState(() => matchMedia(query).matches);
  const theme = preference ?? (systemDark ? "dark" : "light");

  useEffect(() => {
    const media = matchMedia(query);
    const update = () => setSystemDark(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setPreference(next);
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      // The theme remains available for this page when storage is disabled.
    }
  }

  return { theme, toggleTheme };
}

export function ThemeToggle({ theme, toggleTheme, t }) {
  const switchId = useId();

  return (
    <section className="tgl-02" aria-label={t("Pengaturan tampilan")}>
      <label className="tgl-02__row" htmlFor={switchId}>
        <span className="tgl-02__lbl sr-only">{t("Mode gelap")}</span>
        <span className="tgl-02__scene">
          <input
            id={switchId}
            className="tgl-02__sw"
            type="checkbox"
            role="switch"
            checked={theme === "dark"}
            onChange={toggleTheme}
          />
          <span className="tgl-02__stars" aria-hidden="true" />
          <span className="tgl-02__cloud" aria-hidden="true" />
        </span>
      </label>
    </section>
  );
}
