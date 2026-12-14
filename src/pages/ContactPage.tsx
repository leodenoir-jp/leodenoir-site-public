import { PageLanguageHeader } from "../components/PageLanguageHeader";
import { useSiteLanguage } from "../lib/siteLanguage";
import { choose } from "../lib/siteLanguage";
import { localizeService } from "../data/servicesLocalized";
import { useSiteText } from "../data/siteUi";
import { type FormEvent, useState } from "react";
import { Seo } from "../components/Seo";
import { services } from "../data/services";
import { siteConfig } from "../data/site";
import { useMobileLayout } from "../lib/useMobileLayout";

export function ContactPage() {
  const t = useSiteText();
  const { language } = useSiteLanguage();
  const mobile = useMobileLayout();
  const TopicGroup = mobile ? "details" : "div";
  const [review, setReview] = useState<string[] | null>(null);
  const [company, setCompany] = useState(false);
  const companyLabel = language === "ja" ? "会社名" : language === "en" ? "Company name" : "公司名稱";
  const serviceSlug = new URLSearchParams(window.location.search).get("service");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    const topics = [...new Set(formData.getAll("topics").filter(Boolean))];

    if (topics.length === 0) {
      form.reportValidity();
      setStatus("error");
      return;
    }

    const companyName = mobile && formData.get("clientType") === "法人" ? String(formData.get("company") ?? "").trim() : "";
    if (mobile && !review) {
      setStatus("idle");
      setReview([String(formData.get("name")), String(formData.get("email")), t(String(formData.get("clientType"))), companyName, ...topics.map(topic => {
        const match = services.find(s => s.title === topic);
        return match ? localizeService(match, language).title : t("その他");
      }), String(formData.get("message"))].filter(Boolean));
      return;
    }
    setStatus("sending");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          displayLanguage: language,
          name: formData.get("name"),
          email: formData.get("email"),
          clientType: formData.get("clientType"),
          inquiryType: topics.join("、"),
          message: companyName ? `${companyLabel}：${companyName}\n${formData.get("message")}` : formData.get("message")
        })
      });

      if (!response.ok) {
        throw new Error("Failed to submit contact form.");
      }

      form.reset();
      setReview(null);
      setCompany(false);
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };

  return (
    <>
      <Seo title="Contact" description={t("Leo de Noir / Workaholic Owl への相談・依頼はこちらからお問い合わせください。")} />
      <section className="page-hero">
        <div className="container">
          <PageLanguageHeader eyebrow="Contact" />
          <h1>{t("お問い合わせ")}</h1>
          <p>{mobile ? choose(language,"相談内容がまとまっていなくても、お気軽に。","You’re welcome to get in touch, even if your question is still taking shape.","即使還沒整理好想法，也歡迎與我們聯絡。") : t("お問い合わせについては、下記フォームより承っております。必要事項を入力・選択の上、送信ボタンを押してください。")}</p>
        </div>
      </section>
      <section className="section">
        <div className="container contact-layout">
          <form
            className="contact-form"
            name="contact"
            method="POST"
            onSubmit={handleSubmit}
          >
            {status === "sent" ? <p className="form-success">{t("送信しました。")}</p> : null}
            {status === "error" ? <p className="form-success">{t("送信できませんでした。必須項目を確認するか、送信先メールアドレスへ直接ご連絡ください。")}</p> : null}
            <div className="contact-fields" hidden={mobile && !!review}>
            <input type="hidden" name="form-name" value="contact" />
            <label>
              {mobile ? choose(language,"お名前","Name","姓名") : t("名前")} <span>{t("必須")}</span>
              <input type="text" name="name" required autoComplete="name" />
            </label>
            <label>
              {t("メールアドレス")} <span>{t("必須")}</span>
              <input type="email" name="email" required autoComplete="email" />
            </label>
            <fieldset onChange={event => { if (event.target instanceof HTMLInputElement) setCompany(event.target.value === "法人"); }}>
              <legend>{mobile ? choose(language,"個人・法人","Individual or company","個人或公司") : t("法人／個人")} <span>{t("必須")}</span></legend>
              <label className="inline-choice"><input type="radio" name="clientType" value="法人" required /> {t("法人")}</label>
              <label className="inline-choice"><input type="radio" name="clientType" value="個人" defaultChecked={mobile} /> {t("個人")}</label>
            </fieldset>
            {mobile && company && <label>{companyLabel}<input name="company" autoComplete="organization" /></label>}
            {mobile && <label>{choose(language,"ご相談のサービス","Service","諮詢服務")}<select name="topics" defaultValue={services.find(s=>s.slug===serviceSlug)?.title ?? ""}><option value="">{choose(language,"選択してください","Select a service","請選擇服務")}</option>{services.map(s=><option key={s.slug} value={s.title}>{localizeService(s,language).title}</option>)}<option value="その他">{t("その他")}</option></select></label>}
            <TopicGroup className="contact-extra">
            {mobile && <summary>{choose(language,"ほかのサービスも相談する","Include additional services","新增其他諮詢服務")}</summary>}
            <fieldset>
              <legend>{t("お問い合わせいただく項目")} <span>{t("必須")}</span></legend>
              <div className="checkbox-grid">
                {services.map((service) => (
                  <label className="inline-choice" key={service.slug}>
                    <input type="checkbox" name="topics" value={service.title} /> {localizeService(service, language).title}
                  </label>
                ))}
                <label className="inline-choice"><input type="checkbox" name="topics" value="その他" /> {t("その他")}</label>
              </div>
            </fieldset></TopicGroup>
            <label>
              {mobile ? choose(language,"お問い合わせ内容","Message","諮詢內容") : t("メッセージ")} <span>{t("必須")}</span>
              <textarea name="message" rows={mobile ? 5 : 8} required />
            </label>
            </div>
            {mobile && review && <section aria-live="polite"><h2>{language === "ja" ? "送信内容の確認" : language === "en" ? "Review your inquiry" : "確認聯絡內容"}</h2>{review.map((value,i) => <p className="contact-review-line" key={i}>{value}</p>)}<button className="button secondary" type="button" disabled={status === "sending"} onClick={() => setReview(null)}>{language === "ja" ? "修正する" : language === "en" ? "Edit" : "修改"}</button></section>}
            <button className="button primary" type="submit" disabled={status === "sending"}>{status === "sending" ? t("送信中") : mobile && !review ? (language === "ja" ? "入力内容を確認" : language === "en" ? "Review inquiry" : "確認內容") : t("送信する")}</button>
          </form>
          <aside className="contact-aside">
            <h2>{t("送信先")}</h2>
            <p>{siteConfig.contactEmail}</p>
          </aside>
        </div>
      </section>
    </>
  );
}
