import React, { useId, useLayoutEffect, useState } from "react";
import { defaultText } from "./site-content.js";

const storageKey = "nayora-language";


function readLanguage() {
  try {
    return localStorage.getItem(storageKey) === "en" ? "en" : "id";
  } catch {
    return "id";
  }
}

export function useLanguage(admin, content) {
  const [selected, setSelected] = useState(readLanguage);
  const language = admin ? "id" : selected;

  useLayoutEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function changeLanguage(value) {
    if (value !== "id" && value !== "en") return;
    setSelected(value);
    try {
      localStorage.setItem(storageKey, value);
    } catch {
      // The selected language still works for the current page.
    }
  }

  const t = (text) => {
    const translated = content?.text?.[language]?.[text];
    if (text === "Nama pemilik") {
      return translated ?? content?.text?.[language === "id" ? "en" : "id"]?.[text] ?? "";
    }
    return translated ?? defaultText(text, language);
  };
  return { language, changeLanguage, t };
}

export function LanguageSelect({ language, onChange }) {
  const group = useId();

  return (
    <fieldset className="language-select">
      <legend className="sr-only">{language === "en" ? "Website language" : "Bahasa website"}</legend>
      <label lang="id">
        <input type="radio" className="sr-only" name={group} value="id" checked={language === "id"} onChange={() => onChange("id")} aria-label="Bahasa Indonesia" />
        <span aria-hidden="true">ID</span>
      </label>
      <label lang="en">
        <input type="radio" className="sr-only" name={group} value="en" checked={language === "en"} onChange={() => onChange("en")} aria-label="English" />
        <span aria-hidden="true">EN</span>
      </label>
    </fieldset>
  );
}
