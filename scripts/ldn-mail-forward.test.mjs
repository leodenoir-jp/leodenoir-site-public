import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { Webhook } from "svix";
import handler from "../api/ldn-mail-forward.js";

test("verify before forwarding; fix recipient, retry key and failure signal", async t => {
  process.env.LDN_INBOX_WEBHOOK_SECRET = "whsec_" + randomBytes(32).toString("base64");
  process.env.RESEND_API_KEY = "test-only";
  const signer = new Webhook(process.env.LDN_INBOX_WEBHOOK_SECRET);
  const data = { inbox_id: "d123b736-efbe-4104-9a8c-c3306e8f37f8", thread_id: randomUUID(), email_id: randomUUID(), email: { direction: "inbound" } };
  const send = (changes = {}, signed = true) => {
    const body = JSON.stringify({ type: "inbox.email.received", data: { ...data, ...changes } });
    const now = new Date(), id = randomUUID();
    const headers = { "svix-id": id, "svix-timestamp": String(Math.floor(now / 1000)), "svix-signature": signed ? signer.sign(id, now, body) : "invalid" };
    return handler.fetch(new Request("https://example.test/api", { method: "POST", headers, body }));
  };
  let reject = false;
  const forward = t.mock.method(globalThis, "fetch", async (_, init) => {
    assert.deepEqual(JSON.parse(init.body), {to: ["yu.leobiz003@outlook.com"]});
    assert.equal(init.headers["Idempotency-Key"], "ldn-inbox-forward/" + data.email_id);
    return reject ? new Response(null, {status: 429}) : Response.json({id: randomUUID()});
  });
  assert.equal((await send({}, false)).status, 401);
  assert.equal((await send({inbox_id: randomUUID()})).status, 204);
  assert.equal((await send({email: {direction: "outbound"}})).status, 204);
  assert.equal(forward.mock.callCount(), 0);
  assert.equal((await send()).status, 204);
  reject = true;
  assert.equal((await send()).status, 503);
  assert.equal(forward.mock.callCount(), 2);
});
