import { choose, useSiteLanguage, type SiteLanguage } from "../lib/siteLanguage";
export function PageLanguageHeader({ eyebrow }: { eyebrow: string }) {
  const { language, setLanguage } = useSiteLanguage();
  return <><div className="page-intro-top">
    <p className="eyebrow">{eyebrow}</p>
    <div className="page-language-control">
      <span className="page-language-label" id="page-language-label">{choose(language, "表示言語", "Language", "顯示語言")}</span>
      <div className="page-language-options" role="group" aria-labelledby="page-language-label">
        {([['ja','日本語'],['en','English'],['zh-Hant','繁體中文']] as const).map(([value,label]) =>
          <button key={value} type="button" lang={value} aria-pressed={language === value} onClick={() => setLanguage(value as SiteLanguage)}>{label}</button>)}
      </div>
    </div>
  </div>{eyebrow === "About Me" && <nav className="mobile-about-links" aria-label="About Me">
    {([["Profile","人物紹介","個人介紹"],["Philosophy","活動理念","理念"],["Background","経歴・実績","經歷與實績"],["Qualifications","資格","資格"]] as const).map(([id,ja,zh]) =>
      <a href={`#section-${id}`} key={id}>{choose(language,ja,id,zh)}</a>)}
  </nav>}</>;
}
