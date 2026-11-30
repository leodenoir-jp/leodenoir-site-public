import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { transform } = createRequire(require.resolve("vite/package.json"))("esbuild");
const source = readFileSync("src/pages/LearningPlatformPage.tsx", "utf8");
const start = source.indexOf("  const handleLogin = async", source.indexOf("function StudentDashboard("));
const handler = source.slice(start, source.indexOf("  const toggleAvailabilitySlot =", start));

test("actual signup handler blocks concurrent and completed submissions, but permits retry on failure", async () => {
  const js = (await transform(handler, {loader: "tsx"})).code;
  const state = { calls: 0, completed: false, message: "", busy: false };
  let resolve;
  const refs = {authSubmittingRef: {current: false}, signupCompletedRef: {current: false}};
  const context = {
    ...refs, authMode: "signup", authProvider: "email", loginEmail: "test@example.com",
    loginName: "Test", supabaseAvailable: true,
    text: {signUpLinkSent: "登録完了！", authRequestFailure: "error"},
    setAuthBusy: value => state.busy = value,
    setAuthMessage: value => state.message = value,
    setSignupCompleted: value => state.completed = value,
    authPendingKey: "test",
    window: {location: {origin: "https://example.test"}, sessionStorage: {setItem(){}}},
    fetch: () => {state.calls++; return new Promise(r => resolve = r);}
  };
  const submit = new Function(...Object.keys(context), js + "; return handleLogin;")(...Object.values(context));
  const event = {preventDefault(){}};
  let first = submit(event);
  await submit(event);
  assert.equal(state.calls, 1);
  resolve({ok: false, status: 500});
  await first;
  assert.equal(state.completed, false);
  assert.equal(state.busy, false);
  first = submit(event);
  assert.equal(state.calls, 2);
  resolve({ok: true});
  await first;
  assert.equal(state.completed, true);
  assert.equal(state.message, "登録完了！");
  await submit(event);
  assert.equal(state.calls, 2);
  assert.match(source, /disabled=\{authBusy \|\| authStatus === "checking" \|\| \(authMode === "signup" && signupCompleted\)\}/);
  assert.match(source, /role="status"/);
  assert.ok(!source.includes('signUpLinkSent: "StudentID登録リンクをメールで送信しました'));
});
