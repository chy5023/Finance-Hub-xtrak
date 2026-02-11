import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { t as translate } from "./i18n";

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
      return localStorage.getItem("expense-lang") || "de";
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
