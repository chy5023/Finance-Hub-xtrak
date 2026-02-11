import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { t as translate, SUPPORTED_LANGUAGES } from "./i18n";

const SUPPORTED_CODES = SUPPORTED_LANGUAGES.map(l => l.code);

function detectBrowserLanguage(): string {
  if (typeof window === "undefined") return "de";
  const langs = navigator.languages || [navigator.language];
  for (const lang of langs) {
    const code = lang.toLowerCase().split("-")[0];
    if (SUPPORTED_CODES.includes(code)) return code;
  }
  return "de";
}

interface I18nContextType {
  language: string;
  setLanguage: (lang: string) => void;
  t: (key: string) => string;
  currency: string;
  setCurrency: (currency: string) => void;
}

const I18nContext = createContext<I18nContextType>({
  language: "de",
  setLanguage: () => {},
  t: (key: string) => key,
  currency: "CHF",
  setCurrency: () => {},
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("expense-lang");
      if (saved) return saved;
      const detected = detectBrowserLanguage();
      localStorage.setItem("expense-lang", detected);
      return detected;
    }
    return "de";
  });

  const [currency, setCurrency] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("expense-currency") || "CHF";
    }
    return "CHF";
  });

  const handleSetLanguage = useCallback((lang: string) => {
    setLanguage(lang);
    localStorage.setItem("expense-lang", lang);
  }, []);

  const handleSetCurrency = useCallback((cur: string) => {
    setCurrency(cur);
    localStorage.setItem("expense-currency", cur);
  }, []);

  const t = useCallback((key: string) => translate(key, language), [language]);

  return (
    <I18nContext.Provider value={{ language, setLanguage: handleSetLanguage, t, currency, setCurrency: handleSetCurrency }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
