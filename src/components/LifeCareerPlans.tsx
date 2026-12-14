import { useSiteLanguage } from "../lib/siteLanguage";
import { useSiteText } from "../data/siteUi";
import { useMobileLayout } from "../lib/useMobileLayout";
import { useState } from "react";
import type { Route } from "../App";
import { handleNav } from "./Layout";

const plans = [
  {
    tier: "梅",
    name: "初月限定トライアル",
    english: "TRIAL",
    price: "30,000",
    term: "初月",
    direction: "今の自分を知り、まず動き出す",
    planning: "初期行動計画",
    review: "隔週",
    chat: "週1件まで",
    cta: "まずは試す",
    audience: "新規・初月だけ",
    totalPlanning: "初回90分",
    regularSessions: "月2回",
    reviewDetail: "2週間に1回",
    horizon: "最初の30〜90日",
    planDetail: "今の課題を整理し、最初の一歩を具体化",
    chatDetail: "週1件",
    strategy: "対象外"
  },
  {
    tier: "竹",
    name: "スタンダード",
    english: "STANDARD",
    price: "50,000",
    term: "月",
    direction: "3ヶ月先の変化を積み重ねる",
    planning: "3ヶ月・フェーズ単位",
    review: "毎週",
    chat: "平日9〜17時",
    cta: "着実に取り組む",
    audience: "継続伴走",
    totalPlanning: "初回90分",
    regularSessions: "月4回",
    reviewDetail: "週1回",
    horizon: "おおむね3ヶ月",
    planDetail: "段階ごとの目標と取り組みを設計",
    chatDetail: "平日対応",
    strategy: "対象外"
  },
  {
    tier: "松",
    name: "プレミアム",
    english: "PREMIUM",
    price: "75,000",
    term: "月",
    direction: "1年先の未来から、今を逆算する",
    planning: "6〜12ヶ月・月別単位",
    review: "最大週2回",
    chat: "土日祝も対応・優先返信",
    cta: "集中的に取り組む",
    audience: "集中伴走",
    totalPlanning: "初回90分",
    regularSessions: "月最大8回",
    reviewDetail: "週最大2回",
    horizon: "6〜12ヶ月",
    planDetail: "長期目標を月別・週別の行動へ具体化",
    chatDetail: "土日祝対応・優先返信",
    strategy: "+5,000円／月"
  }
] as const;

const cardFacts = [
  ["60分面談", "regularSessions"],
  ["計画", "planning"],
  ["レビュー", "review"],
  ["チャット", "chat"]
] as const;

const comparisonFacts = [
  ["対象", "audience"],
  ["トータルプランニング", "totalPlanning"],
  ["60分面談", "regularSessions"],
  ["レビュー頻度", "reviewDetail"],
  ["見据える期間", "horizon"],
  ["行動プラン", "planDetail"],
  ["チャット", "chatDetail"],
  ["専用戦略書オプション", "strategy"]
] as const;

export function LifeCareerPlans({ route }: { route: Route }) {
  const t = useSiteText();
  const { language } = useSiteLanguage();
  const [showComparison, setShowComparison] = useState(false);
  const mobile = useMobileLayout();
  const [planIndex, setPlanIndex] = useState(1);

  return (
    <section className="career-plans" aria-labelledby="career-plans-title">
      <div className="container career-plans-inner">
        <div className="career-plans-intro">
          <p className="career-plans-eyebrow">LIFE = CAREER COACHING</p>
          <h2 id="career-plans-title">{t("3つのプランから選ぶ")}</h2>
          <p>{t("今の自分を知る。3ヶ月先へ進む。1年先を見通す。")}</p>
          <span className="career-plans-ornament" aria-hidden="true">◆</span>
        </div>

        {mobile && <div className="mobile-plan-picker">{plans.map((plan,i) => <button type="button" key={plan.tier} aria-pressed={i === planIndex} onClick={() => setPlanIndex(i)}>{plan.tier} · {plan.english}</button>)}</div>}
        <div className="career-plan-grid">
          {plans.filter((_,i) => !mobile || i === planIndex).map((plan) => (
            <article className={`career-plan ${plan.tier === "松" ? "career-plan-featured" : ""}`} key={plan.tier}>
              <div className="career-plan-emblem" aria-hidden="true">{plan.tier}</div>
              <p className="career-plan-english">{plan.english}</p>
              <h3>{t(plan.name)}</h3>
              <p className="career-plan-price"><strong>{plan.price}</strong><span>{language === "ja" ? "円／" : language === "en" ? " JPY / " : "日圓／"}{t(plan.term)}</span></p>
              <p className="career-plan-direction">{t(plan.direction)}</p>
              <dl className="career-plan-facts">
                {cardFacts.map(([label, key]) => (
                  <div key={key}><dt>{t(label)}</dt><dd>{t(plan[key])}</dd></div>
                ))}
              </dl>
              <a className="career-plan-cta" href="/contact" onClick={(event) => handleNav(event, "/contact", route.navigate)}>
                {t(plan.cta)}<span aria-hidden="true">→</span>
              </a>
            </article>
          ))}
        </div>

        <div className="career-plan-comparison-control">
          <button type="button" onClick={() => setShowComparison((current) => !current)} aria-expanded={showComparison} aria-controls="career-plan-comparison">
            {showComparison ? t("詳細比較を閉じる") : t("プランを詳しく比較する")}<span aria-hidden="true">{showComparison ? "−" : "+"}</span>
          </button>
        </div>

        {showComparison ? (
          <div id="career-plan-comparison" className="career-plan-comparison">
            <h3>{t("プラン詳細比較")}</h3>
            <div className="career-plan-table-wrap">
              <table>
                <thead><tr><th scope="col">{t("比較項目")}</th>{plans.map((plan) => <th scope="col" key={plan.tier}>{plan.tier}｜{t(plan.name)}</th>)}</tr></thead>
                <tbody>
                  <tr><th scope="row">{t("料金")}</th>{plans.map((plan) => <td key={plan.tier}>{plan.price}{language === "ja" ? "円／" : language === "en" ? " JPY / " : "日圓／"}{t(plan.term)}</td>)}</tr>
                  {comparisonFacts.map(([label, key]) => (
                    <tr key={key}><th scope="row">{t(label)}</th>{plans.map((plan) => <td key={plan.tier}>{t(plan[key])}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="career-plan-mobile-comparison">
              {plans.map((plan) => (
                <article key={plan.tier}>
                  <h4>{plan.tier}｜{t(plan.name)}</h4>
                  <p>{plan.price}{language === "ja" ? "円／" : language === "en" ? " JPY / " : "日圓／"}{t(plan.term)}</p>
                  <dl>{comparisonFacts.map(([label, key]) => <div key={key}><dt>{t(label)}</dt><dd>{t(plan[key])}</dd></div>)}</dl>
                </article>
              ))}
            </div>
            <p className="career-plan-comparison-note">{t("チャット対応は無制限・即時返信を意味しません。対応時間と返信目安は別途ご案内します。")}</p>
          </div>
        ) : null}

        <p className="career-plan-footnote">{t("初回90分トータルプランニング付き（初月のみ）／竹・松は月次更新／松の専用キャリア戦略書は別途有料オプション。結果や昇進を保証するものではありません。")}</p>
      </div>
    </section>
  );
}
