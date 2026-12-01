import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { choose, useSiteLanguage } from "../lib/siteLanguage";
import "./back-to-top.css";

export function BackToTop() {
  const [visible, setVisible] = useState(false);
  const { language } = useSiteLanguage();
  const label = choose(language, "ページトップへ戻る", "Back to top", "返回頁首");

  useEffect(() => {
    const update = () => setVisible(window.scrollY > 320);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  const goToTop = () => {
    // Move keyboard focus away from the button before it hides at the top.
    document.querySelector<HTMLAnchorElement>(".site-header .brand-mark")?.focus({ preventScroll: true });
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
    });
  };

  return (
    <button className="back-to-top" type="button" hidden={!visible} onClick={goToTop} aria-label={label} title={label}>
      <ArrowUp size={22} aria-hidden="true" />
    </button>
  );
}
