import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { lessonNoteEmail, lessonNoteSubject, lessonNoteText } from "../shared/learningEmail.ts";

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

for (const [language, title, nameLabel, noteLabel] of [
  ["ja", "レッスンノート", "生徒名", "今回のレッスンノート"],
  ["en", "Lesson Notes", "Student name", "Lesson notes"],
  ["zh-Hant", "課堂筆記", "學生姓名", "本次課堂筆記"]
]) {
  test(`${language} lesson note email shows student details without a booking ID or introduction`, () => {
    const details = {
      studentName: "Emma",
      studentId: "STU-123",
      lessonName: "1on1 Japanese Lesson",
      dateTime: "2026/12/04 10:00 JST",
      note: "First line\nSecond line",
      language
    };
    const html = lessonNoteEmail(details);
    const plainText = lessonNoteText(details);

    assert.match(html, new RegExp(`<html lang="${language}">`));
    assert.match(html, /font-family:'Yu Gothic'/);
    assert.ok(html.includes(title) && html.includes(nameLabel) && html.includes(noteLabel));
    assert.match(html, /Student ID/);
    assert.match(html, /STU-123/);
    assert.match(html, /First line<br \/>Second line/);
    assert.ok(plainText.includes(`${nameLabel}: Emma`));
    assert.ok(plainText.includes("Student ID: STU-123"));
    assert.ok(plainText.includes("First line\nSecond line"));
    assert.ok(lessonNoteSubject(language).length > 0);
    assert.doesNotMatch(html, /予約ID|Booking ID|レッスンノートをお送りします。|<input|<form|<script/);
    assert.doesNotMatch(plainText, /予約ID|Booking ID|レッスンノートをお送りします。/);
  });
}

test("lesson note email escapes user-provided text", () => {
  const html = lessonNoteEmail({
    studentName: "<Emma>",
    studentId: 'STU-"1"',
    lessonName: "A & B",
    dateTime: "10:00 <JST>",
    note: '<script>alert("x")</script>\r\nQ&A',
    language: "en"
  });

  assert.match(html, /&lt;Emma&gt;/);
  assert.match(html, /STU-&quot;1&quot;/);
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
        copyMessage: "Legacy text should be replaced",
        displayLanguage: "zh-Hant",
        lessonNoteDetails: {
          studentId: "STU-123",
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
    assert.equal(sent[1].subject, "Leo de Noir Learning 課堂筆記");
    assert.match(sent[1].html, /本次課堂筆記/);
    assert.match(sent[1].html, /ノート本文/);
    assert.match(sent[1].html, /Student ID/);
    assert.match(sent[1].html, /STU-123/);
    assert.doesNotMatch(sent[1].html, /講師側の通知|公式サイトから通知がありました/);
    assert.match(sent[1].text, /學生姓名: Emma/);
    assert.match(sent[1].text, /Student ID: STU-123/);
    assert.doesNotMatch(sent[1].text, /Legacy text|予約ID/);
  } finally {
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
