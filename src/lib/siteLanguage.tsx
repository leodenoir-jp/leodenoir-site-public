import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
export type SiteLanguage = "ja" | "en" | "zh-Hant";
export const languageKey = "ldn-platform-language";
const LanguageContext = createContext<{ language: SiteLanguage; setLanguage: (language: SiteLanguage) => void }>({ language: "ja", setLanguage: () => {} });
export function SiteLanguageProvider({ children }: { children: ReactNode }) {
  const [language, update] = useState<SiteLanguage>(() => {
    try { const saved = localStorage.getItem(languageKey); return saved === "en" || saved === "zh-Hant" ? saved : "ja"; } catch { return "ja"; }
  });
  const setLanguage = (next: SiteLanguage) => {
    update(next);
    try { localStorage.setItem(languageKey, next); } catch { /* Keep the selection for this visit when storage is unavailable. */ }
    window.dispatchEvent(new CustomEvent("ldn-language", { detail: next }));
  };
  useEffect(() => {
    const sync = () => { try { const value = localStorage.getItem(languageKey); if (value === "ja" || value === "en" || value === "zh-Hant") update(value); } catch {} };
    window.addEventListener("storage", sync);
    window.addEventListener("ldn-language", sync);
    return () => { window.removeEventListener("storage", sync); window.removeEventListener("ldn-language", sync); };
  }, []);
  return <LanguageContext.Provider value={{ language, setLanguage }}>{children}</LanguageContext.Provider>;
}
export const useSiteLanguage = () => useContext(LanguageContext);
export function LanguageSelect() {
  const { language, setLanguage } = useSiteLanguage();
  return <select className="site-language-select" aria-label="Language / 表示言語 / 顯示語言" value={language} onChange={event => setLanguage(event.target.value as SiteLanguage)}>
    <option value="ja">日本語</option><option value="en">English</option><option value="zh-Hant">繁體中文</option>
  </select>;
}
export const choose = (language: SiteLanguage, ja: string, en: string, zh: string) => language === "en" ? en : language === "zh-Hant" ? zh : ja;
