import { PageLanguageHeader } from "../components/PageLanguageHeader";
import { useState } from "react";
import { useMobileLayout } from "../lib/useMobileLayout";
import { useSiteLanguage } from "../lib/siteLanguage";
import { localizeService } from "../data/servicesLocalized";
import { useSiteText } from "../data/siteUi";
import type { Route } from "../App";
import { SectionHeader } from "../components/SectionHeader";
import { Seo } from "../components/Seo";
import { Building2, MessagesSquare, BookOpen, Mic, ChevronRight } from "lucide-react";
import { choose } from "../lib/siteLanguage";
import { ServiceCard } from "../components/ServiceCard";
import { serviceCategories, services } from "../data/services";

export function ServicesPage({ route }: { route: Route }) {
  const t = useSiteText();
  const { language } = useSiteLanguage();
  const mobile = useMobileLayout();
  const [selected, setSelected] = useState(serviceCategories[1]);
  const icons = [Building2, MessagesSquare, BookOpen, Mic];
  const short = ["組織・人財開発","キャリア・対話","教育","専門相談・制作"];
  return (
    <>
      <Seo title="Services" description={t("法人向け、個人向け、教育、制作依頼の各サービスを一覧で紹介します。")} />
      <section className="page-hero">
        <div className="container">
          <PageLanguageHeader eyebrow="Services" />
          <h1>{t("相談・依頼できること")}</h1>
          <p>{t("目的別にサービスを整理しています。カードを選択すると詳細ページへ移動します。")}</p>
        </div>
      </section>
      {mobile && <nav className="container mobile-categories" aria-label={t("相談・依頼できること")}>{serviceCategories.map((category,i) => {
        const Icon = icons[i]; return <button key={category} aria-pressed={selected === category} onClick={() => setSelected(category)}><Icon size={18}/>{language === "ja" ? short[i] : t(category)}</button>;
      })}</nav>}
      {serviceCategories.filter(category => !mobile || selected === category).map((category) => (
        <section className="section" key={category}>
          <div className="container">
            <SectionHeader title={mobile && language === "ja" ? short[serviceCategories.indexOf(category)] : t(category)} />
            <div className="service-grid">
              {services
                .filter((service) => service.category === category)
                .map((service) => (
                  mobile ? <a key={service.slug} className="learn-row" href={'/services/'+service.slug}><div><strong>{localizeService(service,language).title}</strong><small>{localizeService(service,language).summary}</small><span>{localizeService(service,language).price}</span></div><ChevronRight size={18}/></a> : <ServiceCard key={service.slug} service={localizeService(service, language)} route={route} />
                ))}
            </div>
          </div>
        </section>
      ))}
      {mobile && <section className="section muted"><div className="container"><h2>{choose(language,"どのサービスか迷ったら","Not sure where to start?","不知道該選哪項服務？")}</h2><p>{choose(language,"最適なサービスを提案します。まずは気軽に問い合わせを。","Get in touch and we will help you find the right service.","歡迎聯絡，我們會協助你選擇合適的服務。")}</p><a className="button primary" href="/contact">{t("問い合わせる")}</a></div></section>}
      <section className="section muted">
        <div className="container narrow">
          <h2>{t("お支払いについて")}</h2>
          <p>{t("各種サービス先で支払い方法を指定しております。その際に、キャンセルポリシーおよび予約方法についてもご確認ください。")}</p>
        </div>
      </section>
    </>
  );
}
