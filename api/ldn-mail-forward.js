import { Webhook } from "svix";

const inbox = "d123b736-efbe-4104-9a8c-c3306e8f37f8";
const destination = "yu.leobiz003@outlook.com";
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const status = code => new Response(null, { status: code });

export default {
  async fetch(req) {
    if (req.method !== "POST") return status(405);
    const secret = process.env.LDN_INBOX_WEBHOOK_SECRET;
    const key = process.env.RESEND_API_KEY;
    if (!secret || !key) return status(503);
    let event;
    try {
      const raw = await req.text();
      await new Webhook(secret).verify(raw, Object.fromEntries(req.headers));
      event = JSON.parse(raw);
    } catch {
      return status(401);
    }
    const data = event?.data;
    if (event?.type !== "inbox.email.received" || data?.inbox_id !== inbox) return status(204);
    if (data.email?.direction === "outbound" || ["spam", "trash"].includes(data.thread?.folder)) return status(204);
    if (!uuid.test(data.thread_id) || !uuid.test(data.email_id)) return status(400);
    if (data.email?.from?.trim().toLowerCase().match(/(?:^|<)(?:leobiz555@leodenoir\.com|yu\.leobiz003@outlook\.com)>?$/)) {
      // Avoid loops from forwarded copies and vacation replies, but allow normal owner mail.
      if (/^(?:automatic reply:|自動応答[:：])/i.test(data.email.subject || "")) return status(204);
    }
    try {
      const result = await fetch(`https://api.resend.com/inboxes/${inbox}/threads/${data.thread_id}/emails/${data.email_id}/forward`, {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(12000),
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": `ldn-inbox-forward/${data.email_id}` },
        body: JSON.stringify({ to: [destination] }),
      });
      if (result.ok && (await result.json()).id) return status(204);
      console.error("LDN inbox forwarding failed", result.status);
    } catch {
      console.error("LDN inbox forwarding did not return a confirmation");
    }
    return status(503);
  },
};
