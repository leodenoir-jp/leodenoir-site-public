import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { choose } from "../lib/siteLanguage";
import { validPost, type NewsFeed, type NewsPost, type NewsLanguage, type NewsText } from "../../shared/learningNews";
import "./LearningReports.css";

export function useLearningNews() {
  const [feed, setFeed] = useState<NewsFeed>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    fetch("/api/learning?mode=news", { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error();
        const data = await response.json() as NewsFeed;
        if (!Number.isSafeInteger(data.version) || !Array.isArray(data.posts) || !data.posts.every(validPost)) throw new Error();
        if (!controller.signal.aborted) setFeed(data);
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt]);
  return { feed, setFeed, failed, retry: () => setAttempt(i => i + 1) };
}

export function NewsArticle({ post, language }: { post: NewsPost; language: NewsLanguage }) {
  const local = (text: NewsText) => text[language].trim() || text.ja;
  return (
    <article>
      <p className="report-meta">
        <time dateTime={post.date}>{post.date.replace(/-/g, ".")}</time>
        <span>{post.category}</span>
      </p>
      <h3>{local(post.title)}</h3>
      {post.metrics.length > 0 && <dl className="report-metrics">
        {post.metrics.map(({ label, value, period }, index) => (
          <div key={index}>
            <dt>{local(label)}</dt>
            <dd className="report-number">{Number.isFinite(value) ? value.toLocaleString("en-US") : ""}</dd>
            {local(period) && <dd>{local(period)}</dd>}
          </div>
        ))}
      </dl>}
      <details>
        <summary>
          <span className="report-show">{choose(language, "詳細を見る", "View details", "查看詳情")}</span>
          <span className="report-hide">{choose(language, "詳細を閉じる", "Hide details", "收合詳情")}</span>
          <ChevronDown size={20} aria-hidden="true" />
        </summary>
        <div className="report-body"><p>{local(post.body)}</p></div>
      </details>
    </article>
  );
}

export function LearningReports({ language }: { language: NewsLanguage }) {
  const { feed, failed, retry } = useLearningNews();
  if (!failed && !feed?.posts.length) return null;
  return (
    <section className="learning-reports" lang={language} aria-labelledby="learning-reports-title">
      <p className="report-brand" lang="en">Leo de Noir | Learning Service</p>
      <h2 id="learning-reports-title" lang="en">News &amp; Achievements</h2>
      <p>{choose(language,"学習者の成果とサービスの最新情報", "Learner milestones and service updates", "學員成果與最新服務資訊")}</p>
      {failed && <button className="button secondary" type="button" onClick={retry}>{choose(language,"実績を再読み込み","Retry loading news","重新載入最新消息")}</button>}
      {feed?.posts.map(post => <NewsArticle key={post.id} post={post} language={language} />)}
    </section>
  );
}
