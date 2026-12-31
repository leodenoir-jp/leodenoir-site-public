import { useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { newsLanguages, validPost, type NewsFeed, type NewsLanguage, type NewsPost, type NewsText } from "../../shared/learningNews";
import { NewsArticle, useLearningNews } from "./LearningReports";

const blank = (): NewsText => ({ ja: "", en: "", "zh-Hant": "" });
const labels = { ja: "日本語", en: "English", "zh-Hant": "繁體中文" };

function newPost(): NewsPost {
  return {
    id: crypto.randomUUID(),
    date: new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(new Date()),
    category: "News", title: blank(), body: blank(), metrics: []
  };
}

type Props = { send: (payload: Record<string, unknown>) => Promise<{ feed: NewsFeed }> };

export function LearningNewsAdmin({ send }: Props) {
  const { feed, setFeed, failed, retry } = useLearningNews();
  const [draft, setDraft] = useState<NewsPost>();
  const [language, setLanguage] = useState<NewsLanguage>("ja");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState(false);
  if (failed) return <div role="alert">投稿を取得できませんでした。<button className="button secondary" onClick={retry}>再読み込み</button></div>;
  if (!feed) return <p role="status">投稿を読み込んでいます…</p>;
  const editing = feed.posts.some(item => item.id === draft?.id);

  function open(post?: NewsPost) {
    setDraft(post);
    setLanguage("ja");
    setPreview(false);
    setMessage("");
  }

  async function publish(action: string, post: NewsPost) {
    if (busy || !feed) return;
    const deleting = action === "delete-news";
    if (deleting && !window.confirm(`「${post.title.ja}」を削除しますか？この操作は取り消せません。`)) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await send({ action, version: feed.version, ...(deleting ? { id: post.id } : { post }) });
      setFeed(result.feed);
      open();
      setMessage(deleting ? "投稿を削除しました。" : "LearningのSummaryに反映しました。");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "保存できませんでした。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="platform-card news-admin">
      <div className="news-actions">
        <h3>News &amp; Achievements</h3>
        {!draft && <button type="button" className="button primary" disabled={busy} onClick={() => open(newPost())}><Plus size={17}/>新規投稿</button>}
      </div>
      {!draft ? <>
        {message && <p role="status">{message}</p>}
        {!feed.posts.length && <p>公開中の投稿はありません。</p>}
        {feed.posts.map(post => (
          <div className="news-actions news-row" key={post.id}>
            <div><small>{post.date}　{post.category}</small><div><strong>{post.title.ja}</strong></div></div>
            <div className="news-buttons">
              <button type="button" className="button secondary" disabled={busy} title="編集" aria-label={`編集：${post.title.ja}`} onClick={() => open(post)}><Pencil size={17}/></button>
              <button type="button" className="button secondary" disabled={busy} title="削除" aria-label={`削除：${post.title.ja}`} onClick={() => publish("delete-news", post)}><Trash2 size={17}/></button>
            </div>
          </div>
        ))}
      </> : <form className="platform-form" onSubmit={event => {
        event.preventDefault();
        if (!validPost(draft)) {
          setLanguage("ja");
          setPreview(false);
          setMessage("日付・分類・日本語の見出しと本文、実績の項目名と数値を確認してください。");
          return;
        }
        void publish(editing ? "update-news" : "create-news", draft);
      }}>
        <fieldset disabled={busy} className="news-fields">
          <div className="platform-grid two">
            <label>表示日<input type="date" required value={draft.date} onChange={e=>setDraft({...draft,date:e.target.value})}/></label>
            <label>分類<input required maxLength={60} value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}/></label>
          </div>
          <div className="news-buttons">{newsLanguages.map(lang => (
            <button type="button" className={language === lang ? "button primary" : "button secondary"} key={lang} aria-pressed={language === lang} onClick={()=>setLanguage(lang)}>{labels[lang]}</button>
          ))}</div>
          <label>見出し{language !== "ja" && "（空欄は日本語）"}<input maxLength={150} value={draft.title[language]} onChange={e=>setDraft({...draft,title:{...draft.title,[language]:e.target.value}})}/></label>
          {draft.metrics.map((metric, index) => {
            function update(changes: Partial<typeof metric>) {
              if (draft) setDraft({...draft,metrics:draft.metrics.map((m,i)=>i===index?{...m,...changes}:m)});
            }
            return <div className="news-metric" key={index}>
              <label>実績 {index+1}<input maxLength={100} value={metric.label[language]} onChange={e=>update({label:{...metric.label,[language]:e.target.value}})}/></label>
              <label>数値<input type="number" required min={0} max={99999999} value={Number.isNaN(metric.value) ? "" : metric.value} onChange={e=>update({value:e.target.valueAsNumber})}/></label>
              <label>期間・補足<input maxLength={60} value={metric.period[language]} onChange={e=>update({period:{...metric.period,[language]:e.target.value}})}/></label>
              <button className="button secondary" type="button" title="実績を削除" aria-label={`実績${index+1}を削除`} onClick={()=>setDraft({...draft,metrics:draft.metrics.filter((_,i)=>i!==index)})}><X size={16}/></button>
              <label className="news-description">内訳・説明（任意）
                <textarea rows={3} maxLength={500} value={metric.description?.[language] ?? ""}
                  onChange={e => update({ description: { ...(metric.description ?? blank()), [language]: e.target.value } })}/>
              </label>
            </div>;
          })}
          {draft.metrics.length < 4 && <button type="button" className="button secondary" onClick={()=>setDraft({...draft,metrics:[...draft.metrics,{label:blank(),period:blank(),value:0}]})}><Plus size={16}/>実績を追加</button>}
          <label>本文{language !== "ja" && "（空欄は日本語）"}<textarea rows={8} maxLength={6000} value={draft.body[language]} onChange={e=>setDraft({...draft,body:{...draft.body,[language]:e.target.value}})}/></label>
        </fieldset>
        {preview && <div className="learning-reports"><NewsArticle post={draft} language={language}/></div>}
        {message && <p role="alert">{message}</p>}
        <div className="news-buttons">
          <button type="button" className="button secondary" disabled={busy} onClick={()=>open()}>キャンセル</button>
          <button type="button" className="button secondary" aria-expanded={preview} onClick={()=>setPreview(!preview)}>{preview?"プレビューを閉じる":"プレビュー"}</button>
          <button type="submit" className="button primary" disabled={busy}>{busy?"保存中…":editing?"更新する":"公開する"}</button>
        </div>
      </form>}
    </section>
  );
}
