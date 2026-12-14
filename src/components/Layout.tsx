import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { useMobileLayout } from "../lib/useMobileLayout";
import { BackToTop } from "./BackToTop";
import { choose, useSiteLanguage } from "../lib/siteLanguage";
import { useSiteText } from "../data/siteUi";
import type { MouseEvent, ReactNode } from "react";
import type { Route } from "../App";
import { siteConfig } from "../data/site";

type LayoutProps = {
  children: ReactNode;
  route: Route;
};

export function Layout({ children, route }: LayoutProps) {
  const t = useSiteText();
  const { language } = useSiteLanguage();
  const multilingual = route.path === "/about" || route.path.startsWith("/services") || route.path === "/contact";
  const mobile = useMobileLayout();
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [route.path, mobile]);
  useEffect(() => { document.documentElement.lang = multilingual || route.path.startsWith("/learning") ? language : "ja"; }, [language, route.path, multilingual]);
  return (
    <>
      <a className="skip-link" href="#main-content">
        {t("本文へ移動")}
      </a>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand-mark" href="/" onClick={(event) => handleNav(event, "/", route.navigate)} aria-label={t("TOPへ移動")}>
            <img className="brand-logo" src={siteConfig.logoPath} alt="" />
            <span>
              <strong>{siteConfig.brandName}</strong>
              <small>{siteConfig.organization}</small>
            </span>
          </a>
          {mobile && <button type="button" className="mobile-menu-toggle" aria-label={t("メインナビゲーション")} aria-expanded={menu} aria-controls="site-menu" onClick={() => setMenu(!menu)}>{menu ? <X size={20} /> : <Menu size={20} />}</button>}
          {(!mobile || menu) && <nav id="site-menu" className="main-nav" aria-label={t("メインナビゲーション")} onClick={() => setMenu(false)}>
            {siteConfig.navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={isActive(route.path, item.href) ? "active" : ""}
                onClick={(event) => handleNav(event, item.href, route.navigate)}
              >
                {t(item.label)}
              </a>
            ))}
          </nav>}
        </div>
      </header>
      <main id="main-content" data-page={route.path}>{children}</main>
      <Footer route={route} />
      <BackToTop />
    </>
  );
}

function Footer({ route }: { route: Route }) {
  const t = useSiteText();
  const { language } = useSiteLanguage();
  const menu = [
    ...siteConfig.navItems.filter((item) => item.href !== "/contact"),
    { label: "プライバシーポリシー", href: "/privacy" },
    { label: "特定商取引法に基づく表記", href: "/specified-commercial-transactions" }
  ];

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <section>
          <div className="footer-brand-lockup">
            <img src={siteConfig.logoPath} alt="" />
            <p className="footer-brand">{siteConfig.officialName}</p>
          </div>
          <p>{choose(language, siteConfig.description, "The official home of Leo de Noir / Workaholic Owl: dialogue, education, practical support and creative work, helping individuals and organizations take the lead in their own lives and work.", "Leo de Noir / Workaholic Owl官方網站，透過對話、教育、實務支持與創作，陪伴個人與組織掌握人生及工作的方向。")}</p>
          <p className="footer-meta">{choose(language, "運営者：", "Operator: ", "經營者：")}{siteConfig.operator}</p>
          <p className="footer-meta">
            <a href={`mailto:${siteConfig.contactEmail}`}>{siteConfig.contactEmail}</a>
          </p>
        </section>
        <section>
          <h2>Site Menu</h2>
          <ul>
            {menu.map((item) => (
              <li key={item.href}>
                <a href={item.href} onClick={(event) => handleNav(event, item.href, route.navigate)}>
                  {t(item.label)}
                </a>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2>Contact</h2>
          <p>
            <a href="/contact" onClick={(event) => handleNav(event, "/contact", route.navigate)}>
              {t("お問い合わせフォーム")}
            </a>
          </p>
        </section>
        <section>
          <h2>SNS Links</h2>
          <ul className="footer-sns-icons">
            {siteConfig.snsLinks.map((sns) => (
              <li key={sns.label}>
                {sns.url ? (
                  <a href={sns.url} target="_blank" rel="noreferrer" aria-label={sns.label} title={sns.label}>
                    <img src={sns.logoPath} alt="" />
                  </a>
                ) : (
                  <span aria-label={`${sns.label}（URL未設定）`}>
                    <img src={sns.logoPath} alt="" />
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="copyright">© {new Date().getFullYear()} {siteConfig.officialName}</p>
    </footer>
  );
}

export function handleNav(event: MouseEvent<HTMLAnchorElement>, href: string, navigate: (href: string) => void) {
  if (href.startsWith("http") || href.startsWith("mailto:")) return;
  event.preventDefault();
  navigate(href);
}

function isActive(path: string, href: string) {
  if (href === "/") return path === "/";
  return path === href || path.startsWith(`${href}/`);
}
