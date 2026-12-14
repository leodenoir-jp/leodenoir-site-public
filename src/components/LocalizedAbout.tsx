import { PageLanguageHeader } from "./PageLanguageHeader";
import type { Route } from "../App";
import { aboutLocalized } from "../data/aboutLocalized";
import { siteConfig } from "../data/site";
import { useSiteText } from "../data/siteUi";
import { handleNav } from "./Layout";
import { Seo } from "./Seo";
import { SectionHeader } from "./SectionHeader";
export function LocalizedAbout({ route, language }: { route: Route; language: "en" | "zh-Hant" }) {
  const c = aboutLocalized[language];
  const t = useSiteText();
  return <>
    <Seo title="About Me" description={c.description} />
    <section className="page-hero"><div className="container"><PageLanguageHeader eyebrow="About Me" /><h1>{c.headline}</h1><p>{c.intro}</p></div></section>
    <section className="section"><div className="container profile-layout"><img src="/images/operator-profile.png" alt={c.photo}/><div><SectionHeader eyebrow="Profile" title={c.name}/>{c.profile.map(p=><p key={p}>{p}</p>)}</div></div></section>
    <section className="section"><div className="container narrow"><SectionHeader eyebrow="Philosophy" title={c.philosophyTitle}/>{c.philosophy.map(p=><p key={p}>{p}</p>)}<div className="button-row">{[["/contact","問い合わせる"],["/services","相談・依頼する"]].map(([href,label])=><a key={href} className="button primary" href={href} onClick={e=>handleNav(e,href,route.navigate)}>{t(label)}</a>)}</div></div></section>
    <section className="section"><div className="container narrow"><SectionHeader eyebrow="Background" title={c.backgroundTitle}/>{c.background.map(b=><div className="background-block" key={b.title}><h3>{b.title}</h3>{b.paragraphs.map(p=><p key={p}>{p}</p>)}</div>)}<SectionHeader eyebrow="Achievements" title={c.achievementsTitle}/>{c.achievements.map(b=><div className="background-block" key={b.title}><h3>{b.title}</h3><ul className="check-list">{b.items.map(p=><li key={p}>{p}</li>)}</ul></div>)}</div></section>
<section className="section muted"><div className="container info-grid about-support-grid" id="section-Qualifications"><article className="info-block"><h2>{c.qualificationsTitle}</h2>{c.qualifications.map(q=><div key={q.title}><h3>{q.title}</h3><ul>{q.items.map(p=><li key={p}>{p}</li>)}</ul></div>)}</article><article className="info-block"><h2>{c.socialTitle}</h2><ul className="sns-activity-grid">{siteConfig.snsLinks.map(s=><li key={s.label}><a className="sns-activity-card" href={s.url} target="_blank" rel="noreferrer" aria-label={`${s.media} ${s.accountName}`}><span className="sns-media-name">{s.media}</span><span className="sns-card-body"><img className="sns-logo-image" src={s.logoPath} alt=""/><span className="sns-account-name">{s.accountName}</span></span></a></li>)}</ul></article></div></section>
  </>;
}
