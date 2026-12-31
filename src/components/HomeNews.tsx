import { useState } from "react";
import { ArrowUpRight, ChevronDown, Minus, Plus } from "lucide-react";
import { homeNews } from "../data/homeNews";
import "./HomeNews.css";

const visibleCount = 5;

export function HomeNews() {
  const [showAll, setShowAll] = useState(false);
  const items = homeNews.map(({ date, category, title, body, linkLabel, href }) => (
    <details className="news-item" data-kind={category} key={date + title}>
      <summary>
        <time dateTime={date}>{date.replace(/-/g, ".")}</time>
        <span className="news-kind">{category}</span>
        <span className="news-title">{title}</span>
        <span className="news-mark" aria-hidden="true">
          <Plus size={18} strokeWidth={1.7} />
          <Minus size={18} strokeWidth={1.7} />
        </span>
      </summary>
      <div className="news-copy">
        <p>{body}</p>
        <a href={href} target="_blank" rel="noopener noreferrer">
          {linkLabel}<ArrowUpRight size={16} strokeWidth={1.7} aria-hidden="true" />
        </a>
      </div>
    </details>
  ));

  return (
    <section className="top-news" id="news" aria-labelledby="news-title">
      <div className="container">
        <div className="news-heading">
          <div>
            <p className="eyebrow">News</p>
            <h2 id="news-title">お知らせ</h2>
          </div>
          {items.length > visibleCount && (
            <button type="button" id="news-all" aria-controls="news-archive" aria-expanded={showAll}
              onClick={() => setShowAll(current => !current)}>
              <span>{showAll ? "Show Less" : "View All"}</span>
              <ChevronDown size={18} strokeWidth={1.7} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="news-lines">
          {items.slice(0, visibleCount)}
          <div hidden={!showAll} id="news-archive">{items.slice(visibleCount)}</div>
        </div>
      </div>
    </section>
  );
}
