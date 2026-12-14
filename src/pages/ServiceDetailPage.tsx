import { PageLanguageHeader } from "../components/PageLanguageHeader";
import { useSiteLanguage } from "../lib/siteLanguage";
import { useMobileLayout } from "../lib/useMobileLayout";
import { localizeService } from "../data/servicesLocalized";
import { tarotTermsLocalized } from "../data/tarotTermsLocalized";
import { useSiteText } from "../data/siteUi";
import type { Route } from "../App";
import type { ReactNode } from "react";
import { handleNav } from "../components/Layout";
import { LifeCareerPlans } from "../components/LifeCareerPlans";
import { Seo } from "../components/Seo";
import { getServiceBySlug } from "../data/services";
import { tarotContactTerms, tarotEmailTerms } from "../data/tarotTerms";

export function ServiceDetailPage({ route }: { route: Route }) {
  const mobile = useMobileLayout();
  const t = useSiteText();
  const { language } = useSiteLanguage();
  const slug = route.path.replace("/services/", "");
  const original = getServiceBySlug(slug);
  const service = original ? localizeService(original, language) : undefined;
  const emailTerms = language === "ja" ? tarotEmailTerms : tarotTermsLocalized[language].email;
  const contactTerms = language === "ja" ? tarotContactTerms : tarotTermsLocalized[language].contact;

  if (!service) {
    return (
      <>
        <Seo title={t("サービスが見つかりません")} description={t("指定されたサービスページは見つかりませんでした。")} />
        <section className="page-hero">
          <div className="container">
            <h1>{t("サービスが見つかりません")}</h1>
            <a className="button primary" href="/services" onClick={(event) => handleNav(event, "/services", route.navigate)}>
              {t("Servicesへ戻る")}
            </a>
          </div>
        </section>
      </>
    );
  }

  const hasBookingPage = service.slug === "personal-counseling" || service.slug === "tarot-card-reading";
  const isLifeCareer = service.slug === "life-career-coaching";
  const overview = (
    <DetailSection title={t("サービス概要")}>
      {service.overviewHeading ? <h3 className="detail-overview-heading">{service.overviewHeading}</h3> : null}
      {service.overview.map((paragraph) => (
        <p key={typeof paragraph === "string" ? paragraph : paragraph.text} className={typeof paragraph === "string" ? undefined : "detail-overview-emphasis"}>
          {typeof paragraph === "string" ? paragraph : <strong>{paragraph.text}</strong>}
        </p>
      ))}
    </DetailSection>
  );

  return (
    <>
      <Seo title={service.title} description={service.summary} />
      <section className="page-hero service-detail-hero">
        <div className="container">
          <PageLanguageHeader eyebrow={t(service.category)} />
          <div className="two-column">
            <div>
              <h1>{service.title}</h1>
              <p>{service.catchCopy}</p>
            </div>
            <img src={service.image} alt="" />
          </div>
        </div>
      </section>
      {isLifeCareer ? (
        <>
          <section className="section career-overview">
            <div className="container">{overview}</div>
          </section>
          <LifeCareerPlans route={route} />
        </>
      ) : null}
      <section className="section">
        <div className="container detail-layout">
          <article className="detail-main">
            {!isLifeCareer ? overview : null}
            <DetailSection title={t("このサービスで相談・依頼できること")}>
              <CheckList items={service.availableFor} />
            </DetailSection>
            {!isLifeCareer ? (
              <>
                <DetailSection title={t("対象となる方")}>
                  {service.audienceIntro?.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  {service.audience.length > 0 ? <CheckList items={service.audience} /> : null}
                </DetailSection>
                <DetailSection title={t("料金")}>
                  {service.price ? <p className="detail-price">{service.price}</p> : null}
                  {service.priceDetails?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                  {service.priceItems && service.priceItems.length > 0 ? <CheckList items={service.priceItems} /> : null}
                </DetailSection>
                <DetailSection title={t("実施方法")}>
                  {service.methodIntro?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                  {service.methodItems && service.methodItems.length > 0 ? <CheckList items={service.methodItems} /> : null}
                  {service.method.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                </DetailSection>
              </>
            ) : null}
            {service.slug === "tarot-card-reading" ? (
              <>
                <section className="detail-section tarot-email-section" aria-labelledby="tarot-email-title">
                  <h2 id="tarot-email-title">{t("メール鑑定について")}</h2>
                  <p className="tarot-email-scope">{t("以下の料金・お届け日数・質問回数は、メール鑑定のみのご案内です。オンライン・対面鑑定には適用されません。")}</p>
                  {emailTerms.map((section) => (
                    <div className="tarot-email-topic" key={section.title}>
                      <h3>{section.title}</h3>
                      {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                    </div>
                  ))}
                </section>
                <DetailSection title={t("ご連絡・返信期限・キャンセルについて（全鑑定共通）")}>
                  {contactTerms.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                </DetailSection>
              </>
            ) : null}
            <DetailSection title={t("注意事項")}>
              {service.notes.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </DetailSection>
          </article>
          <aside className="detail-side" aria-label={t("問い合わせ導線")}>
            <p className="category-label">{t(service.category)}</p>
            <h2>{t("問い合わせ")}</h2>
            <p>{t("内容が固まっていない段階でも、まずはお問い合わせフォームからご相談ください。")}</p>
            <a className={`button ${hasBookingPage ? "secondary" : "primary"}`} href={mobile ? `/contact?service=${service.slug}` : "/contact"} onClick={(event) => handleNav(event, event.currentTarget.getAttribute("href")!, route.navigate)}>
              {t("問い合わせる")}
            </a>
            {service.externalUrl ? (
              <a
                className={`button ${hasBookingPage ? "primary" : "secondary"}`}
                href={service.externalUrl}
                onClick={service.externalUrl.startsWith("/") ? (event) => handleNav(event, service.externalUrl ?? "/", route.navigate) : undefined}
              >
                {hasBookingPage
                  ? t("予約する")
                  : service.externalUrl.startsWith("/learning")
                    ? t("Learningページで確認する")
                    : t("外部サイトで確認する")}
              </a>
            ) : null}
          </aside>
        </div>
      </section>
    </>
  );
}

function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  const mobile = useMobileLayout();
  if (mobile) return <details className="detail-section mobile-detail"><summary>{title}</summary>{children}</details>;
  return (
    <section className="detail-section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="check-list">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
