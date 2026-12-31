export const newsLanguages = ["ja", "en", "zh-Hant"] as const;
export type NewsLanguage = typeof newsLanguages[number];
export type NewsText = Record<NewsLanguage, string>;
export type NewsMetric = { value: number; label: NewsText; period: NewsText; description?: NewsText };
export type NewsPost = {
  id: string;
  date: string;
  category: string;
  title: NewsText;
  body: NewsText;
  metrics: NewsMetric[];
};
export type NewsFeed = { version: number; posts: NewsPost[] };

export function validPost(value: unknown): value is NewsPost {
  if (!value || typeof value !== "object") return false;
  const post = value as NewsPost;
  const validText = (text: NewsText, max: number, required = true) =>
    !!text && newsLanguages.every(lang => typeof text[lang] === "string" && text[lang].length <= max) &&
    (!required || !!text.ja.trim());
  if (typeof post.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(post.date)) return false;
  const date = new Date(post.date);
  return typeof post.id === "string" && /^[a-zA-Z0-9-]{1,64}$/.test(post.id) &&
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === post.date &&
    typeof post.category === "string" && !!post.category.trim() && post.category.length <= 60 &&
    validText(post.title, 150) && validText(post.body, 6000) &&
    Array.isArray(post.metrics) && post.metrics.length <= 4 &&
    post.metrics.every(m => m && Number.isInteger(m.value) && m.value >= 0 && m.value <= 99999999 &&
      validText(m.label, 100) && validText(m.period, 60, false) &&
      (m.description === undefined || validText(m.description, 500, false))) &&
    JSON.stringify(post).length <= 30000;
}
