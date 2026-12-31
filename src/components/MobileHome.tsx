import { ArrowRight, Building2, MessagesSquare, BookOpen, Mic, ChevronRight } from "lucide-react";
import { Seo } from "./Seo";
import { HomeNews } from "./HomeNews";
export function MobileHome() {
  return <div className="public-mobile"><Seo title="TOP" description="Leo de Noir / Workaholic Owl 公式サイト" />
<section className="home-brand"><img src="/images/ldn-logo.png" alt="" /><h1>Leo de Noir</h1><p className="tagline">自ら成長し、変化する個人と、<br />自律型組織へ。</p><p className="description">対話・教育・実務支援・表現活動を通じて、個人と組織が自分の役割を見つめ、自ら次の一歩を選び取るための公式窓口です。</p><div className="actions"><a className="action primary" href="/services">Servicesを見る</a><a className="action" href="/contact">相談する</a></div></section>
  <HomeNews />
  <section className="section"><p className="eyebrow">ABOUT</p><h2>あなたの言葉にならない<br />想いを整理し、<br />成長と変化に伴走します。</h2><p>一人ひとりの可能性を信じ、その人が持つ力を最大限に引き出すことを、活動の軸としています。</p><a className="textlink" href="/about">運営者と活動理念<ArrowRight size={18} aria-hidden="true" /></a></section>
  <section className="contact-band"><p className="eyebrow">CONTACT</p><h2>最適なサービスを提案します。<br />まずは気軽に問い合わせを。</h2><a className="action primary" href="/contact">お問い合わせへ<ArrowRight size={18} aria-hidden="true" /></a></section>
  <section className="section"><p className="eyebrow">ENTRANCES</p><h2>主要事業および活動</h2><a className="entrance" href="/services"><Building2 size={18} aria-hidden="true" /><div><h3>組織変革・人財開発支援</h3><span>人材育成・組織変革・人的資本経営</span></div></a><a className="entrance" href="/services"><MessagesSquare size={18} aria-hidden="true" /><div><h3>キャリア形成・対話支援</h3><span>仕事・人生・人間関係の対話と整理</span></div></a><a className="entrance" href="/learning"><BookOpen size={18} aria-hidden="true" /><div><h3>教育</h3><span>日本語レッスン・英語発音コーチング</span></div></a><a className="entrance" href="/services"><Mic size={18} aria-hidden="true" /><div><h3>専門相談・制作依頼</h3><span>不動産終活相談・音声制作・ナレーション</span></div></a></section>
  <section className="section"><p className="eyebrow">FEATURED SERVICES</p><h2>代表サービス</h2><div className="services"><a href="/services/human-capital-consulting">人的資本経営・組織変革支援<ChevronRight size={18} aria-hidden="true" /></a><a href="/services/life-career-coaching">ライフ=キャリアコーチング<ChevronRight size={18} aria-hidden="true" /></a><a href="/learning/japanese">1on1日本語レッスン<ChevronRight size={18} aria-hidden="true" /></a><a href="/services/voice-production-narration">音声制作・ナレーション<ChevronRight size={18} aria-hidden="true" /></a></div></section>
  </div>;
}
