import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

test("only the tutor can publish news; edits persist, stale writes fail and a deleted feed stays empty", async t => {
  const { build } = createRequire(require.resolve("vite/package.json"))("esbuild");
  const bundle = await build({ entryPoints: ["api/learning.ts"], bundle: true, write: false, platform: "node", format: "cjs", packages: "external" });
  const module = { exports: {} };
  new Function("require", "module", "exports", bundle.outputFiles[0].text)(require, module, module.exports);
  const login = { email: "tutor@example.test", password: "test-only" };
  const env = {
    VITE_SUPABASE_URL: "https://news.example.invalid", SUPABASE_SERVICE_ROLE_KEY: "test-service-role",
    LEARNING_TUTOR_LOGIN_EMAIL: login.email, LEARNING_TUTOR_LOGIN_PASSWORD: login.password
  };
  for (const [key, value] of Object.entries(env)) {
    const old = process.env[key];
    t.after(() => { if (old === undefined) delete process.env[key]; else process.env[key] = old; });
    process.env[key] = value;
  }
  const files = new Map();
  let bucket;
  const name = "ldn-learning-news";
  const json = (data, status = 200) => Response.json(data, { status });
  t.mock.method(globalThis, "fetch", async (input, options = {}) => {
    const path = new URL(String(input)).pathname.replace("/storage/v1/", "");
    if (path === "bucket/" + name) return bucket ? json(bucket) : json({ message: "Bucket not found", statusCode: "404" }, 400);
    if (path === "bucket" && options.method === "POST") {
      bucket = JSON.parse(options.body);
      return json({ name });
    }
    if (path === "object/list/" + name) return json([...files.keys()].sort().reverse().map(name => ({ name })));
    if (path === "object/" + name && options.method === "DELETE") {
      for (const file of JSON.parse(options.body).prefixes) files.delete(file);
      return json([]);
    }
    assert.ok(path.startsWith("object/" + name + "/"), path);
    const key = path.split("/").at(-1);
    if (options.method === "POST") {
      assert.equal(files.has(key), false);
      files.set(key, await new Response(options.body).text());
      return json({ Key: key });
    }
    return new Response(files.get(key));
  });
  async function call(body, token) {
    const result = {};
    await module.exports.default(
      { method: body ? "POST" : "GET", query: { mode: "news" }, body, headers: token ? { authorization: "Bearer " + token } : {} },
      { setHeader() {}, status(code) { result.status = code; return { json(data) { result.data = data; } }; } }
    );
    return result;
  }
  const original = (await call()).data.posts[0];
  assert.deepEqual(original.metrics.map(item => item.value), [16, 36, 12, 23]);
  for (const [lang, industry] of [["ja", "半導体"], ["en", "semiconductors"], ["zh-Hant", "半導體"]]) {
    const levels = original.metrics[0].description[lang].split("\n");
    assert.deepEqual(levels.map(line => Number(line.match(/[:：]\s*(\d+)/)[1])), [3, 5, 3, 5]);
    assert.ok(original.metrics[1].description[lang].includes(industry));
    assert.ok(!original.body[lang].includes(industry));
  }
  const { token } = (await call({ action: "admin-login", ...login })).data;
  const update = { action: "update-news", version: 0, post: { ...original, category: "Report" } };
  for (const action of ["create-news", "update-news", "delete-news"]) {
    assert.equal((await call({ ...update, action })).status, 401);
  }
  assert.equal((await call({ ...update, post: { ...original, date: "2027-02-30" } }, token)).status, 400);
  assert.equal(bucket, undefined);
  assert.equal((await call(update, token)).status, 200);
  assert.equal(bucket.public, false);
  assert.equal((await call(update, token)).status, 409);
  const post = { ...original, id: "notice", date: "2027-02-10", metrics: [] };
  assert.equal((await call({ action: "create-news", version: 1, post }, token)).status, 200);
  assert.deepEqual((await call()).data.posts, [post, update.post]);
  for (const [version, id] of [[2, original.id], [3, post.id]]) {
    assert.equal((await call({ action: "delete-news", version, id }, token)).status, 200);
  }
  assert.equal(files.size, 1);
  assert.deepEqual((await call()).data, { version: 4, posts: [] });
});
