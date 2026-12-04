import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { lessonNoteEmail } from "../shared/learningEmail.ts";

const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))("esbuild");

async function loadContactHandler() {
  const result = await build({
    entryPoints: ["./api/contact.ts"],
    bundle: true,
    write: false,
    platform: "node",
    format: "cjs"
  });
  const module = { exports: {} };
  new Function("module", "exports", result.outputFiles[0].text)(module, module.exports);
  return module.exports.default;
}

test("lesson note email keeps lesson details and line breaks readable", () => {
  const html = lessonNoteEmail({
    studentName: "Emma",
    bookingId: "BR-123",
    lessonName: "1on1日本語レッスン / 日常会話",
    dateTime: "2026/12/04 10:00 JST",
    note: "今日の表現\n次回までに練習"
  });

  assert.match(html, /<html lang="ja">/);
  assert.match(html, /font-family:'Yu Gothic'/);
  assert.match(html, /Emma 様/);
  assert.match(html, /1on1日本語レッスン \/ 日常会話/);
  assert.match(html, /2026\/12\/04 10:00 JST/);
  assert.match(html, /今日の表現<br \/>次回までに練習/);
  assert.match(html, /BR-123/);
  assert.doesNotMatch(html, /<input|<form|<script/);
});

test("lesson note email escapes user-provided text", () => {
  const html = lessonNoteEmail({
    studentName: "<Emma>",
    bookingId: 'BR-"1"',
    lessonName: "A & B",
    dateTime: "10:00 <JST>",
    note: '<script>alert("x")</script>\r\nQ&A'
  });

  assert.match(html, /&lt;Emma&gt; 様/);
  assert.match(html, /BR-&quot;1&quot;/);
  assert.match(html, /A &amp; B/);
  assert.match(html, /10:00 &lt;JST&gt;/);
  assert.match(html, /&lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt;<br \/>Q&amp;A/);
  assert.doesNotMatch(html, /<script>/);
});

test("contact API applies the lesson note design only to the student copy", async () => {
  const handler = await loadContactHandler();
  const originalFetch = globalThis.fetch;
  const originalEnv = {
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    CONTACT_FROM_EMAIL: process.env.CONTACT_FROM_EMAIL,
    CONTACT_TO_EMAIL: process.env.CONTACT_TO_EMAIL
  };
  const sent = [];
  globalThis.fetch = async (_url, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true };
  };
  process.env.RESEND_API_KEY = "test-key";
  process.env.CONTACT_FROM_EMAIL = "sender@example.com";
  process.env.CONTACT_TO_EMAIL = "owner@example.com";

  try {
    let status;
    await handler({
      method: "POST",
      body: {
        name: "Emma",
        email: "emma@example.com",
        inquiryType: "Learningレッスンノート",
        message: "講師側の通知",
        copyToRequester: true,
        copyMessage: "Emma 様\n\nノート本文",
        lessonNoteDetails: {
          bookingId: "BR-123",
          lessonName: "日常会話",
          dateTime: "2026/12/04 10:00 JST",
          note: "ノート本文"
        }
      }
    }, {
      setHeader() {},
      status(code) {
        status = code;
        return { json() {} };
      }
    });

    assert.equal(status, 200);
    assert.equal(sent.length, 2);
    assert.equal(sent[0].to, "owner@example.com");
    assert.match(sent[0].html, /講師側の通知/);
    assert.equal(sent[1].to, "emma@example.com");
    assert.match(sent[1].html, /今回のレッスンノート/);
    assert.match(sent[1].html, /ノート本文/);
    assert.doesNotMatch(sent[1].html, /講師側の通知|公式サイトから通知がありました/);
    assert.equal(sent[1].text, "Emma 様\n\nノート本文");
  } finally {
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
