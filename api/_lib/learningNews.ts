import type { SupabaseClient } from "@supabase/supabase-js";
import { initialLearningNews } from "../../src/data/learningReports.js";
import { validPost, type NewsFeed } from "../../shared/learningNews.js";

const bucket = "ldn-learning-news";
const file = (version: number) => String(version).padStart(12, "0") + ".json";

export async function readNews(client: SupabaseClient, initialize = false): Promise<NewsFeed> {
  const info = await client.storage.getBucket(bucket);
  if (info.error) {
    if (!/bucket not found/i.test(info.error.message)) throw info.error;
    if (!initialize) return initialLearningNews();
    const created = await client.storage.createBucket(bucket, { public: false, allowedMimeTypes: ["application/json"] });
    if (created.error) throw created.error;
    return initialLearningNews();
  }
  if (info.data.public) throw new Error("Expected private news storage");
  const store = client.storage.from(bucket);
  const list = await store.list("", { limit: 1, sortBy: { column: "name", order: "desc" } });
  if (list.error) throw list.error;
  if (!list.data.length) return initialLearningNews();
  const name = list.data[0].name;
  const result = await store.download(name);
  if (result.error) throw result.error;
  const feed: NewsFeed = JSON.parse(await result.data.text());
  if (!Number.isSafeInteger(feed.version) || file(feed.version) !== name ||
      !Array.isArray(feed.posts) || !feed.posts.every(validPost)) throw new Error("Invalid news edition");
  return feed;
}

export async function writeNews(client: SupabaseClient, body: Record<string, unknown>) {
  const conflict = { status: 409, message: "別の更新があります。ページを再読み込みしてください。" };
  const invalid = { status: 400, message: "日付・見出し・本文・実績の入力を確認してください。" };
  const post = body.post;
  const deleting = body.action === "delete-news";
  if (!deleting && !validPost(post)) return invalid;
  const current = await readNews(client, true);
  if (current.version !== body.version) return conflict;
  const posts = [...current.posts];
  if (deleting) {
    const index = posts.findIndex(item => item.id === body.id);
    if (index < 0) return conflict;
    posts.splice(index, 1);
  } else if (validPost(post)) {
    const index = posts.findIndex(item => item.id === post.id);
    if (body.action === "create-news" && index < 0) posts.unshift(post);
    else if (body.action === "update-news" && index >= 0) posts[index] = post;
    else return conflict;
  }
  posts.sort((a,b) => b.date.localeCompare(a.date));
  const next = { version: current.version + 1, posts };
  const bytes = new TextEncoder().encode(JSON.stringify(next));
  if (bytes.length > 2000000) return { status: 413, message: "投稿全体の容量が上限に達しました。" };
  const store = client.storage.from(bucket);
  // Concurrent edits target the same immutable name; only one can succeed.
  const saved = await store.upload(file(next.version), bytes, { contentType: "application/json", upsert: false });
  if (saved.error) {
    if (/duplicate|already exists/i.test(saved.error.message)) return conflict;
    throw saved.error;
  }
  if (current.version) {
    const cleanup = await store.remove([file(current.version)]);
    if (cleanup.error) console.error("Previous learning news edition could not be removed.");
  }
  return { status: 200, feed: next };
}
