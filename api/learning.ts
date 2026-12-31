import { isPayPalPaymentLink, isPaymentCurrencySupported } from "../shared/paymentMethods.js";
import { tutorBankOfferEmail } from "../shared/tutorBankOffer.js";
import { overlapsWeeklyBlock } from "../shared/weeklyBlocks.js";
import { learningEmail } from "../shared/learningEmail.js";
import { readNews, writeNews } from "./_lib/learningNews.js";

declare const process: {
  env: Record<string, string | undefined>;
};

declare const Buffer: {
  from: (value: string, encoding?: string) => { toString: (encoding: string) => string };
};

type ApiRequest = {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
};

type ApiResponse = {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => { json: (body: unknown) => void };
};

type AvailabilityInput = {
  start: string;
  end: string;
  timezone: string;
  deliveryMode: "online" | "inPerson";
  note: string;
};

type PurchaseOfferRecord = {
  id: string;
  offer_id: string;
  student_id: string;
  lesson_kind: "japanese" | "english";
  lesson_menu_id: string;
  package_label: string;
  duration_minutes: 25 | 50;
  quantity: number;
  currency: "USD" | "JPY";
  unit_price: number;
  base_price?: number;
  payment_adjusted_price?: number;
  variable_processing_rate?: number;
  pricing_reference_rate?: number;
  final_customer_price?: number;
  total_amount: number;
  payment_method: "PayPal" | "PayPay" | "BankTransfer";
  payment_link: string | null;
  receipt_requested: boolean;
  receipt_name: string | null;
  display_language: "ja" | "en" | "zh-Hant";
  status: "pending_payment" | "paid" | "cancelled";
  offered_at: string;
  paid_at: string | null;
  receipt_sent_at: string | null;
  students: {
    id: string;
    student_id: string;
    email: string;
    name: string | null;
  };
};

type PlannedBooking = {
  start: string;
  end: string;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ownerEmail = "yu.leobiz003@outlook.com";
const tutorNotificationEmail = process.env.LEARNING_TUTOR_TO_EMAIL || process.env.CONTACT_TO_EMAIL || "leobiz555@leodenoir.com";
const adminSessionPrefix = "learning-admin:";

function cleanText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") return error.message;
  return "Unknown error";
}

function normalizeBody(value: unknown): Record<string, unknown> {
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return value && typeof value === "object" ? value as Record<string, unknown> : {};
}

function getBearerToken(headers?: Record<string, string | string[] | undefined>) {
  const header = headers?.authorization;
  const value = Array.isArray(header) ? header[0] : header;
  return value?.startsWith("Bearer ") ? value.slice(7) : "";
}

async function createServiceClient() {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) throw new Error("Supabase server configuration is missing.");
  const { createClient } = await import("@supabase/supabase-js");
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

async function authenticatedStudent(req: ApiRequest, serviceClient: any) {
  const token = getBearerToken(req.headers);
  if (!token) throw new Error("Unauthorized");
  const url = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anonKey) throw new Error("Supabase auth configuration is missing.");
  const { createClient } = await import("@supabase/supabase-js");
  const auth = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await auth.auth.getUser(token);
  if (error || !data.user?.id) throw new Error("Unauthorized");
  const result = await serviceClient.from("students").select("id,email,name").eq("auth_user_id", data.user.id).maybeSingle();
  if (result.error) throw result.error;
  if (!result.data || result.data.email.toLowerCase() !== data.user.email?.toLowerCase()) throw new Error("Unauthorized");
  return result.data as { id: string; email: string; name: string | null };
}

async function requestStudentBookings(body: Record<string, unknown>, req: ApiRequest, res: ApiResponse) {
  const serviceClient = await createServiceClient();
  const student = await authenticatedStudent(req, serviceClient);
  const inputs = Array.isArray(body.bookings) ? body.bookings : [];
  if (inputs.length < 1 || inputs.length > 12) return res.status(400).json({ message: "予約候補は1〜12枠で指定してください。" });
  const lessonKind = cleanText(body.lessonKind);
  const lessonMenuId = cleanText(body.lessonMenuId);
  if (!["japanese", "english"].includes(lessonKind) || !lessonMenuId) return res.status(400).json({ message: "レッスン種別を確認してください。" });
  const now = new Date();
  const slots = inputs.map((value) => {
    const input = value && typeof value === "object" ? value as Record<string, unknown> : {};
    const start = new Date(cleanText(input.start));
    const end = new Date(cleanText(input.end));
    const minutes = (end.getTime() - start.getTime()) / 60_000;
    return { start, end, minutes, note: cleanText(input.note).slice(0, 1000) };
  });
  if (slots.some((slot) => !Number.isFinite(slot.start.getTime()) || !Number.isFinite(slot.end.getTime()) || slot.start <= now || slot.start.getTime() > now.getTime() + 90 * 86_400_000 || slot.minutes < 25 || slot.minutes > 180)) {
    return res.status(400).json({ message: "予約日時を確認してください。" });
  }
  if (slots.some(s => overlapsWeeklyBlock(+s.start, +s.end))) return res.status(409).json({ message: "予定ブロックと重なるため予約できません。" });
  const sorted = [...slots].sort((a, b) => a.start.getTime() - b.start.getTime());
  if (sorted.some((slot, index) => index > 0 && slot.start < sorted[index - 1].end)) return res.status(400).json({ message: "予約候補が重複しています。" });
  const [packagesResult, bookingsResult, availabilityResult] = await Promise.all([
    serviceClient.from("lesson_packages").select("lesson_kind,lesson_menu_id,purchased_lessons,remaining_lessons").eq("student_id", student.id).eq("lesson_kind", lessonKind),
    serviceClient.from("bookings").select("lesson_kind,status").eq("student_id", student.id).neq("status", "cancelled"),
    serviceClient.from("availability_slots").select("starts_at,ends_at").gte("starts_at", sorted[0].start.toISOString()).lte("starts_at", sorted[sorted.length - 1].start.toISOString())
  ]);
  if (packagesResult.error) throw packagesResult.error;
  if (bookingsResult.error) throw bookingsResult.error;
  if (availabilityResult.error) throw availabilityResult.error;
  const listedSlots = availabilityResult.data ?? [];
  if (slots.some((slot) => !listedSlots.some((listed: Record<string, unknown>) => (
    new Date(String(listed.starts_at)).getTime() === slot.start.getTime()
    && new Date(String(listed.ends_at)).getTime() >= slot.end.getTime()
  )))) return res.status(409).json({ message: "選択した枠は現在公開されていません。再読み込みしてください。" });
  const packages = packagesResult.data ?? [];
  const purchased = packages.reduce((sum: number, item: Record<string, unknown>) => sum + Number(item.purchased_lessons), 0);
  const remaining = packages.reduce((sum: number, item: Record<string, unknown>) => sum + Number(item.remaining_lessons), 0);
  const activeBookings = (bookingsResult.data ?? []).filter((item: Record<string, unknown>) => item.lesson_kind === lessonKind).length;
  if (remaining < slots.length || purchased - activeBookings < slots.length) {
    return res.status(409).json({ message: "購入済みレッスンの残り回数を確認してください。" });
  }
  const { randomUUID } = await import("node:crypto");
  const rows = slots.map((slot) => ({
    id: randomUUID(), student_id: student.id, lesson_kind: lessonKind, lesson_menu_id: lessonMenuId,
    requested_at: now.toISOString(), requested_slot: slot.start.toISOString(), timezone: "Asia/Tokyo",
    status: "requested", note: slot.note, created_at: now.toISOString(), updated_at: now.toISOString()
  }));
  const reservationIds: string[] = [];
  for (let index = 0; index < rows.length; index += 1) {
    const reservation = await serviceClient.from("calendar_reservations").insert({
      source_type: "learning", source_id: rows[index].id, starts_at: slots[index].start.toISOString(),
      ends_at: slots[index].end.toISOString(), status: "active", owner_student_id: student.id
    });
    if (reservation.error) {
      if (reservationIds.length) {
        const rollback = await serviceClient.from("calendar_reservations").delete().eq("source_type", "learning").in("source_id", reservationIds);
        if (rollback.error) throw rollback.error;
      }
      if (reservation.error.code === "23P01") return res.status(409).json({ message: "選択した枠に別の予約が入りました。再読み込みして選択してください。" });
      throw reservation.error;
    }
    reservationIds.push(rows[index].id);
  }
  const inserted = await serviceClient.from("bookings").insert(rows).select("id,lesson_kind,lesson_menu_id,requested_at,requested_slot,timezone,status,note");
  if (inserted.error) {
    const rollback = await serviceClient.from("calendar_reservations").delete().eq("source_type", "learning").in("source_id", reservationIds);
    if (rollback.error) throw rollback.error;
    throw inserted.error;
  }
  return res.status(200).json({ bookings: inserted.data ?? [] });
}

async function requestStudentBookingChange(body: Record<string, unknown>, req: ApiRequest, res: ApiResponse) {
  const serviceClient = await createServiceClient();
  const student = await authenticatedStudent(req, serviceClient);
  const bookingId = cleanText(body.bookingId);
  const status = cleanText(body.status);
  const reason = cleanText(body.reason);
  if (!/^[0-9a-f-]{36}$/i.test(bookingId) || !["reschedule_requested", "cancel_requested"].includes(status) || !reason || reason.length > 2000) {
    return res.status(400).json({ message: "変更内容を確認してください。" });
  }
  const existing = await serviceClient.from("bookings").select("id,status,note").eq("id", bookingId).eq("student_id", student.id).maybeSingle();
  if (existing.error) throw existing.error;
  if (!existing.data || !["requested", "approved"].includes(existing.data.status)) return res.status(409).json({ message: "この予約は変更できません。" });
  const note = [existing.data.note, `変更希望: ${reason}`].filter(Boolean).join("\n");
  const updated = await serviceClient.from("bookings").update({ status, note, updated_at: new Date().toISOString() })
    .eq("id", bookingId).eq("student_id", student.id).eq("status", existing.data.status).select("id,status,note").maybeSingle();
  if (updated.error) throw updated.error;
  if (!updated.data) return res.status(409).json({ message: "予約状態が更新されました。再読み込みしてください。" });
  return res.status(200).json({ booking: updated.data });
}

async function updateAdminBooking(body: Record<string, unknown>, req: ApiRequest, res: ApiResponse) {
  await assertTutor(getBearerToken(req.headers));
  const bookingId = cleanText(body.bookingId);
  const status = cleanText(body.status);
  if (!/^[0-9a-f-]{36}$/i.test(bookingId) || !["approved", "cancelled"].includes(status)) return res.status(400).json({ message: "予約を確認してください。" });
  const serviceClient = await createServiceClient();
  const existing = await serviceClient.from("bookings").select("id,status").eq("id", bookingId).maybeSingle();
  if (existing.error) throw existing.error;
  if (!existing.data || existing.data.status === "cancelled") return res.status(409).json({ message: "予約はすでに変更されています。" });
  if (status === "cancelled") {
    const released = await serviceClient.from("calendar_reservations").update({ status: "cancelled", updated_at: new Date().toISOString() })
      .eq("source_type", "learning").eq("source_id", bookingId);
    if (released.error) throw released.error;
  }
  const updated = await serviceClient.from("bookings").update({ status, updated_at: new Date().toISOString() })
    .eq("id", bookingId).eq("status", existing.data.status).select("id,status").maybeSingle();
  if (updated.error || !updated.data) {
    if (status === "cancelled") await serviceClient.from("calendar_reservations").update({ status: "active" }).eq("source_type", "learning").eq("source_id", bookingId);
    if (updated.error) throw updated.error;
    return res.status(409).json({ message: "予約状態が更新されました。再読み込みしてください。" });
  }
  return res.status(200).json({ booking: updated.data });
}

async function markLessonNoteSent(body: Record<string, unknown>, req: ApiRequest, res: ApiResponse) {
  await assertTutor(getBearerToken(req.headers));
  const bookingId = cleanText(body.bookingId);
  const note = cleanText(body.note);
  if (!/^[0-9a-f-]{36}$/i.test(bookingId) || !note || note.length > 10000) return res.status(400).json({ message: "レッスンノートを確認してください。" });
  const serviceClient = await createServiceClient();
  const updated = await serviceClient.from("bookings").update({ lesson_note: note, lesson_note_sent_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", bookingId).eq("status", "approved").is("lesson_note_sent_at", null).select("id,lesson_note_sent_at").maybeSingle();
  if (updated.error) throw updated.error;
  if (!updated.data) return res.status(409).json({ message: "送信済み、または未確定の予約です。" });
  return res.status(200).json({ booking: updated.data });
}

function tutorAdminEmail() {
  return (process.env.LEARNING_TUTOR_LOGIN_EMAIL || "yu.biz003@outlook.com").trim().toLowerCase();
}

function tutorAdminPassword() {
  return process.env.LEARNING_TUTOR_LOGIN_PASSWORD || "";
}

function tutorAdminSecret() {
  return process.env.LEARNING_TUTOR_SESSION_SECRET
    || process.env.SUPABASE_SERVICE_ROLE_KEY
    || process.env.RESEND_API_KEY
    || tutorAdminPassword();
}

async function signAdminPayload(payload: string) {
  const { createHmac } = await import("node:crypto");
  return createHmac("sha256", tutorAdminSecret()).update(payload).digest("base64url");
}

async function createAdminSession(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  if (!tutorAdminPassword() || normalizedEmail !== tutorAdminEmail() || password !== tutorAdminPassword()) throw new Error("Unauthorized");
  const payload = Buffer.from(JSON.stringify({
    email: normalizedEmail,
    exp: Date.now() + 1000 * 60 * 60 * 8
  })).toString("base64url");
  const signature = await signAdminPayload(payload);
  return `${adminSessionPrefix}${payload}.${signature}`;
}

async function verifyAdminSession(token: string) {
  if (!token.startsWith(adminSessionPrefix)) return null;
  const [payload, signature] = token.slice(adminSessionPrefix.length).split(".");
  if (!payload || !signature || signature !== await signAdminPayload(payload)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { email?: string; exp?: number };
    if (parsed.email !== tutorAdminEmail() || !parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function assertTutor(token: string) {
  if (!token) throw new Error("Unauthorized");
  const admin = await verifyAdminSession(token);
  if (admin) return admin;
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) throw new Error("Supabase auth configuration is missing.");
  const { createClient } = await import("@supabase/supabase-js");
  const authClient = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await authClient.auth.getUser(token);
  if (error || data.user?.email?.toLowerCase() !== ownerEmail) throw new Error("Unauthorized");
  return data.user;
}

async function loginTutor(body: Record<string, unknown>, res: ApiResponse) {
  const token = await createAdminSession(cleanText(body.email), cleanText(body.password));
  return res.status(200).json({ token });
}

function queryValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatMoney(amount: number, currency: "USD" | "JPY") {
  return new Intl.NumberFormat(currency === "USD" ? "en-US" : "ja-JP", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
}

function normalizeVariableProcessingRate(value: string | number | undefined, fallback = 0.041) {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) && parsed >= 0 && parsed < 1 ? parsed : fallback;
}

function roundPaymentPrice(amount: number, currency: "USD" | "JPY") {
  void currency;
  return Math.ceil(amount);
}

function paymentVariableRate(method: "PayPal" | "PayPay") {
  return method === "PayPal"
    ? normalizeVariableProcessingRate(process.env.VITE_PAYPAL_VARIABLE_PROCESSING_RATE)
    : normalizeVariableProcessingRate(process.env.VITE_PAYPAY_VARIABLE_PROCESSING_RATE, 0);
}

function purchasePricing(unitPrice: number, quantity: number, currency: "USD" | "JPY", paymentMethod: "PayPal" | "PayPay") {
  const baseTotal = unitPrice * quantity;
  const pricingReferenceRate = normalizeVariableProcessingRate(process.env.VITE_PAYPAL_VARIABLE_PROCESSING_RATE);
  const paymentAdjustedPrice = roundPaymentPrice(baseTotal / (1 - pricingReferenceRate), currency);
  return {
    basePrice: baseTotal,
    paymentAdjustedPrice,
    paymentMethod,
    variableProcessingRate: paymentVariableRate(paymentMethod),
    pricingReferenceRate,
    finalCustomerPrice: paymentAdjustedPrice
  };
}

function renderEmailHtml(content: string) {
  return `<div style="font-family:'Yu Gothic','游ゴシック',YuGothic,'Hiragino Kaku Gothic ProN',Meiryo,Arial,sans-serif;color:#111827;line-height:1.75;font-size:15px">${content}</div>`;
}

async function sendEmail({
  to,
  bcc,
  replyTo,
  subject,
  text,
  html,
  attachments
}: {
  to: string;
  bcc?: string;
  replyTo: string;
  subject: string;
  text: string;
  html: string;
  attachments?: Array<{ filename: string; content: string }>;
}) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = (process.env.CONTACT_FROM_EMAIL || process.env.STUDENT_AUTH_FROM_EMAIL)?.trim();
  if (!apiKey || !from) throw new Error("Mail configuration is missing.");
  if (!apiKey.startsWith("re_")) {
    console.error("Learning email configuration is invalid.", { reason: "RESEND_API_KEY format" });
    throw new Error("Mail configuration is invalid.");
  }
  const payload = {
    from,
    to,
    ...(bcc ? { bcc } : {}),
    reply_to: replyTo,
    subject,
    text,
    html,
    attachments
  };
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "User-Agent": "Leo-de-Noir/1.0"
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const errorBody = await response.text();
    console.error("Learning email send failed.", {
      status: response.status,
      statusText: response.statusText,
      errorBody
    });
    if (response.status === 403 && /only send testing emails|verify a domain|resend\.dev/i.test(errorBody)) {
      throw new Error("Resend testing domain restriction.");
    }
    throw new Error("Failed to send email.");
  }
  const result = await response.json().catch(() => ({})) as { id?: string };
  console.info("Learning email accepted.", {
    provider: "resend",
    emailId: result.id || "unknown",
    recipientCount: bcc ? 2 : 1
  });
  return result.id;
}

function normalizeAvailability(value: unknown): AvailabilityInput | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const start = cleanText(record.start);
  const end = cleanText(record.end);
  const timezone = cleanText(record.timezone) || "Asia/Tokyo";
  const deliveryMode = cleanText(record.deliveryMode) === "inPerson" ? "inPerson" : "online";
  const includesOffset = (dateTime: string) => /(?:Z|[+-]\d{2}:\d{2})$/i.test(dateTime);
  const normalizeDateTime = (dateTime: string) => (
    dateTime && !includesOffset(dateTime) && timezone === "Asia/Tokyo" ? `${dateTime}+09:00` : dateTime
  );
  const startDate = new Date(normalizeDateTime(start));
  const endDate = new Date(normalizeDateTime(end));
  if (!start || !end || Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) return null;
  return {
    start: startDate.toISOString(),
    end: endDate.toISOString(),
    timezone,
    deliveryMode,
    note: cleanText(record.note)
  };
}

async function listAvailability(res: ApiResponse) {
  const serviceClient = await createServiceClient();
  const { data, error } = await serviceClient
    .from("availability_slots")
    .select("id,starts_at,ends_at,timezone,delivery_mode,note")
    .gte("ends_at", new Date().toISOString())
    .order("starts_at", { ascending: true });
  if (error) throw error;
  return res.status(200).json({
    slots: (data ?? []).filter((s: Record<string, unknown>) => !overlapsWeeklyBlock(Date.parse(String(s.starts_at)), Date.parse(String(s.ends_at)))).map((slot: Record<string, unknown>) => ({
      id: String(slot.id),
      start: String(slot.starts_at),
      end: String(slot.ends_at),
      timezone: String(slot.timezone || "Asia/Tokyo"),
      deliveryMode: slot.delivery_mode === "inPerson" ? "inPerson" : "online",
      note: ""
    }))
  });
}

async function listAdmin(req: ApiRequest, res: ApiResponse) {
  await assertTutor(getBearerToken(req.headers));
  const serviceClient = await createServiceClient();
  const [slotsResult, offersResult, studentsResult, bookingsResult, reviewsResult] = await Promise.all([
    serviceClient.from("availability_slots").select("id,starts_at,ends_at,timezone,delivery_mode,note").order("starts_at", { ascending: true }),
    serviceClient.from("lesson_purchase_offers").select("*,students(id,student_id,email,name)").order("offered_at", { ascending: false }),
    serviceClient.from("students").select("id,student_id,email,name,zoom_link,lesson_packages(lesson_kind,lesson_menu_id,package_label,currency,unit_price,purchased_lessons,remaining_lessons,purchased_at)").order("created_at", { ascending: false }),
    serviceClient.from("bookings").select("id,lesson_kind,lesson_menu_id,requested_at,requested_slot,timezone,status,note,lesson_note,lesson_note_sent_at,students(student_id,email,name)").order("requested_slot", { ascending: true }),
    serviceClient.from("lesson_reviews").select("id,student_name,student_email,rating,comment,status,posted_at").order("posted_at", { ascending: false })
  ]);
  if (slotsResult.error) throw slotsResult.error;
  if (bookingsResult.error) throw bookingsResult.error;
  const purchaseOffersReady = !offersResult.error;
  const studentsReady = !studentsResult.error;
  if (offersResult.error) {
    console.error("Learning purchase offers could not be loaded.", {
      code: offersResult.error.code,
      message: offersResult.error.message
    });
  }
  if (studentsResult.error) {
    console.error("Learning students could not be loaded.", {
      code: studentsResult.error.code,
      message: studentsResult.error.message
    });
  }
  if (studentsResult.error) throw studentsResult.error;
  if (reviewsResult.error) {
    console.error("Learning reviews could not be loaded.", {
      code: reviewsResult.error.code,
      message: reviewsResult.error.message
    });
  }
  return res.status(200).json({
    slots: slotsResult.data ?? [],
    offers: purchaseOffersReady ? offersResult.data ?? [] : [],
    students: studentsReady ? studentsResult.data ?? [] : [],
    bookings: bookingsResult.data ?? [],
    purchaseOffersReady,
    studentsReady,
    reviews: reviewsResult.error ? [] : (reviewsResult.data ?? []).map((review) => mapLessonReview(review)),
    reviewsReady: !reviewsResult.error
  });
}

function mapLessonReview(record: Record<string, unknown>, includeEmail = true) {
  return {
    id: String(record.id),
    studentName: String(record.student_name),
    studentEmail: includeEmail && typeof record.student_email === "string" ? record.student_email : undefined,
    rating: Number(record.rating),
    comment: String(record.comment),
    postedAt: String(record.posted_at),
    status: String(record.status)
  };
}

async function listApprovedReviews(res: ApiResponse) {
  const serviceClient = await createServiceClient();
  const { data, error } = await serviceClient.from("lesson_reviews")
    .select("id,student_name,rating,comment,status,posted_at")
    .eq("status", "approved")
    .order("posted_at", { ascending: false });
  if (error) throw error;
  return res.status(200).json({ reviews: (data ?? []).map((record: Record<string, unknown>) => mapLessonReview(record, false)) });
}

async function submitLessonReview(body: Record<string, unknown>, res: ApiResponse) {
  const studentName = cleanText(body.studentName);
  const studentEmail = cleanText(body.studentEmail).toLowerCase();
  const comment = cleanText(body.comment);
  const rating = Number(body.rating);
  if (!studentName || studentName.length > 100 || !comment || comment.length > 3000
    || !Number.isInteger(rating) || rating < 1 || rating > 5
    || (studentEmail && (!emailPattern.test(studentEmail) || studentEmail.length > 254))) {
    return res.status(400).json({ message: "表示名・評価・コメントの入力内容を確認してください。" });
  }
  const serviceClient = await createServiceClient();
  const { data, error } = await serviceClient.from("lesson_reviews").insert({
    student_name: studentName,
    student_email: studentEmail || null,
    rating,
    comment
  }).select("id,student_name,rating,comment,status,posted_at").single();
  if (error) throw error;
  return res.status(201).json({ review: mapLessonReview(data, false) });
}

async function approveLessonReview(body: Record<string, unknown>, req: ApiRequest, res: ApiResponse) {
  await assertTutor(getBearerToken(req.headers));
  const reviewId = cleanText(body.reviewId);
  if (!/^[0-9a-f-]{36}$/i.test(reviewId)) return res.status(400).json({ message: "レビューIDが正しくありません。" });
  const serviceClient = await createServiceClient();
  const { data, error } = await serviceClient.from("lesson_reviews")
    .update({ status: "approved", approved_at: new Date().toISOString() })
    .eq("id", reviewId)
    .eq("status", "pending")
    .select("id,student_name,rating,comment,status,posted_at")
    .maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json({ message: "確認待ちのレビューが見つかりません。" });
  return res.status(200).json({ review: mapLessonReview(data) });
}

async function upsertStudent(body: Record<string, unknown>, req: ApiRequest, res: ApiResponse) {
  await assertTutor(getBearerToken(req.headers));
  const studentId = cleanText(body.studentId).toUpperCase();
  const email = cleanText(body.email).toLowerCase();
  const name = cleanText(body.name) || email.split("@")[0];

  if (!/^[A-Z0-9_-]{3,40}$/.test(studentId) || !emailPattern.test(email)) {
    return res.status(400).json({ message: "Student IDとメールアドレスを確認してください。" });
  }

  const serviceClient = await createServiceClient();
  const [emailResult, idResult] = await Promise.all([
    serviceClient.from("students").select("id,student_id,email,name").eq("email", email).maybeSingle(),
    serviceClient.from("students").select("id,student_id,email,name").eq("student_id", studentId).maybeSingle()
  ]);
  if (emailResult.error) return res.status(502).json({ message: `Student email lookup failed: ${emailResult.error.message}`, code: emailResult.error.code });
  if (idResult.error) return res.status(502).json({ message: `Student ID lookup failed: ${idResult.error.message}`, code: idResult.error.code });
  if (emailResult.data && idResult.data && emailResult.data.id !== idResult.data.id) {
    return res.status(409).json({ message: "Student IDとメールアドレスが別々の生徒に登録されています。" });
  }

  const existing = emailResult.data ?? idResult.data;
  if (existing) {
    const { data, error } = await serviceClient
      .from("students")
      .update({ student_id: studentId, email, name, updated_at: new Date().toISOString() })
      .eq("id", existing.id)
      .select("id,student_id,email,name")
      .single();
    if (error) return res.status(502).json({ message: `Student update failed: ${error.message}`, code: error.code });
    return res.status(200).json({ message: "生徒情報を更新しました。", student: data });
  }

  const { data, error } = await serviceClient
    .from("students")
    .insert({ student_id: studentId, email, name, provider: "email" })
    .select("id,student_id,email,name")
    .single();
  if (error) return res.status(502).json({ message: `Student insert failed: ${error.message}`, code: error.code });
  return res.status(200).json({ message: "生徒情報を登録しました。", student: data });
}

async function findAuthStudentByEmail(body: Record<string, unknown>, req: ApiRequest, res: ApiResponse) {
  await assertTutor(getBearerToken(req.headers));
  const email = cleanText(body.email).toLowerCase();
  if (!emailPattern.test(email)) return res.status(400).json({ message: "メールアドレスを確認してください。" });

  const serviceClient = await createServiceClient();
  const { data: publicProfile, error: profileError } = await serviceClient
    .from("students")
    .select("id,auth_user_id,student_id,email,name,provider,created_at")
    .eq("email", email)
    .maybeSingle();
  if (profileError) {
    console.error("Exact student profile lookup failed.", { code: profileError.code, message: profileError.message });
    return res.status(502).json({ message: `Student profile lookup failed: ${profileError.message}` });
  }

  for (let page = 1; page <= 10; page += 1) {
    const { data, error } = await serviceClient.auth.admin.listUsers({ page, perPage: 100 });
    if (error) {
      console.error("Exact student auth lookup failed.", { message: error.message, status: error.status });
      return res.status(502).json({ message: `Supabase Auth lookup failed: ${error.message}` });
    }
    const authUser = (data.users as Array<{ id: string; email?: string; user_metadata?: Record<string, unknown>; app_metadata?: Record<string, unknown> }>).find((user) => user.email?.toLowerCase() === email);
    if (authUser) {
      const metadata = authUser.user_metadata && typeof authUser.user_metadata === "object"
        ? authUser.user_metadata as Record<string, unknown>
        : {};
      return res.status(200).json({
        found: true,
        email: authUser.email,
        name: cleanText(metadata.full_name) || cleanText(metadata.name),
        provider: authUser.app_metadata?.provider ?? "",
        publicProfile: publicProfile ?? null
      });
    }
    if (data.users.length < 100) break;
  }

  return res.status(200).json({ found: false, publicProfile: publicProfile ?? null });
}

async function findStudentById(body: Record<string, unknown>, req: ApiRequest, res: ApiResponse) {
  await assertTutor(getBearerToken(req.headers));
  const studentId = cleanText(body.studentId).toUpperCase();
  if (!/^[A-Z0-9_-]{3,40}$/.test(studentId)) {
    return res.status(400).json({ message: "Student IDを確認してください。" });
  }

  const serviceClient = await createServiceClient();
  const { data, error } = await serviceClient
    .from("students")
    .select("id,auth_user_id,student_id,email,name,provider,created_at")
    .eq("student_id", studentId)
    .maybeSingle();
  if (error) throw error;
  return res.status(200).json({ found: Boolean(data), student: data ?? null });
}

async function findAuthStudentById(body: Record<string, unknown>, req: ApiRequest, res: ApiResponse) {
  await assertTutor(getBearerToken(req.headers));
  const studentId = cleanText(body.studentId).toUpperCase();
  if (!/^[A-Z0-9_-]{3,40}$/.test(studentId)) {
    return res.status(400).json({ message: "Student IDを確認してください。" });
  }

  const serviceClient = await createServiceClient();
  for (let page = 1; page <= 10; page += 1) {
    const { data, error } = await serviceClient.auth.admin.listUsers({ page, perPage: 100 });
    if (error) {
      console.error("Exact auth Student ID lookup failed.", { message: error.message, status: error.status });
      return res.status(502).json({ message: `Supabase Auth lookup failed: ${error.message}` });
    }
    const authUser = (data.users as Array<{ id: string; email?: string; user_metadata?: Record<string, unknown>; app_metadata?: Record<string, unknown> }>).find((user) => {
      const metadata = user.user_metadata && typeof user.user_metadata === "object"
        ? user.user_metadata as Record<string, unknown>
        : {};
      return [metadata.student_id, metadata.studentId]
        .map((value) => cleanText(value).toUpperCase())
        .includes(studentId);
    });
    if (authUser) {
      const metadata = authUser.user_metadata && typeof authUser.user_metadata === "object"
        ? authUser.user_metadata as Record<string, unknown>
        : {};
      const { data: publicProfile, error: profileError } = await serviceClient
        .from("students")
        .select("id,auth_user_id,student_id,email,name,provider,created_at")
        .or(`auth_user_id.eq.${authUser.id},email.eq.${authUser.email ?? ""}`)
        .limit(1)
        .maybeSingle();
      if (profileError) throw profileError;
      return res.status(200).json({
        found: true,
        email: authUser.email ?? "",
        name: cleanText(metadata.full_name) || cleanText(metadata.name),
        provider: authUser.app_metadata?.provider ?? "",
        publicProfile: publicProfile ?? null
      });
    }
    if (data.users.length < 100) break;
  }

  return res.status(200).json({ found: false, publicProfile: null });
}

async function grantPaidPackage(body: Record<string, unknown>, req: ApiRequest, res: ApiResponse) {
  await assertTutor(getBearerToken(req.headers));
  const studentId = cleanText(body.studentId).toUpperCase();
  const email = cleanText(body.email).toLowerCase();
  const lessonKind = cleanText(body.lessonKind) === "english" ? "english" : "japanese";
  const lessonMenuId = cleanText(body.lessonMenuId);
  const packageLabel = cleanText(body.packageLabel);
  const currency = cleanText(body.currency) === "JPY" ? "JPY" : "USD";
  const unitPrice = Number(body.unitPrice);
  const quantity = Math.floor(Number(body.quantity));

  if (!/^[A-Z0-9_-]{3,40}$/.test(studentId) || !emailPattern.test(email)) {
    return res.status(400).json({ message: "Student IDとメールアドレスを確認してください。" });
  }
  if (!lessonMenuId || !packageLabel || quantity < 1 || quantity > 100 || !Number.isFinite(unitPrice) || unitPrice < 0) {
    return res.status(400).json({ message: "付与するパッケージ内容を確認してください。" });
  }

  const serviceClient = await createServiceClient();
  const { data: student, error: studentError } = await serviceClient
    .from("students")
    .select("id,student_id,email,name")
    .eq("student_id", studentId)
    .eq("email", email)
    .maybeSingle();
  if (studentError) throw studentError;
  if (!student) return res.status(404).json({ message: "Student IDとメールアドレスが一致する生徒が見つかりません。" });

  const { data: existingPackage, error: findError } = await serviceClient
    .from("lesson_packages")
    .select("id,purchased_lessons,remaining_lessons")
    .eq("student_id", student.id)
    .eq("lesson_kind", lessonKind)
    .eq("lesson_menu_id", lessonMenuId)
    .eq("unit_price", unitPrice)
    .order("purchased_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (findError) throw findError;

  if (existingPackage) {
    const { data, error } = await serviceClient
      .from("lesson_packages")
      .update({
        package_label: packageLabel,
        purchased_lessons: Number(existingPackage.purchased_lessons) + quantity,
        remaining_lessons: Number(existingPackage.remaining_lessons) + quantity,
        purchased_at: new Date().toISOString()
      })
      .eq("id", existingPackage.id)
      .select("id,lesson_kind,lesson_menu_id,package_label,currency,unit_price,purchased_lessons,remaining_lessons,purchased_at")
      .single();
    if (error) throw error;
    return res.status(200).json({ message: `${quantity}回分を既存パッケージへ追加しました。`, student, lessonPackage: data });
  }

  const { data, error } = await serviceClient
    .from("lesson_packages")
    .insert({
      student_id: student.id,
      lesson_kind: lessonKind,
      lesson_menu_id: lessonMenuId,
      package_label: packageLabel,
      currency,
      unit_price: unitPrice,
      purchased_lessons: quantity,
      remaining_lessons: quantity,
      purchased_at: new Date().toISOString()
    })
    .select("id,lesson_kind,lesson_menu_id,package_label,currency,unit_price,purchased_lessons,remaining_lessons,purchased_at")
    .single();
  if (error) throw error;
  return res.status(200).json({ message: `${quantity}回分のパッケージを付与しました。`, student, lessonPackage: data });
}

function dateOnly(value: unknown) {
  const normalized = cleanText(value);
  return /^\d{4}-\d{2}-\d{2}$/.test(normalized) ? normalized : "";
}

function recurringStartTimes(value: unknown) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map(cleanText).filter((time) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)))].sort();
}

function recurringWeekdays(value: unknown) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map(Number).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))].sort();
}

function buildRecurringBookingPlan(startDate: string, endDate: string, weekdays: number[], startTimes: string[], durationMinutes: number) {
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  const plan: PlannedBooking[] = [];

  for (const cursor = new Date(start); cursor <= end; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
    if (!weekdays.includes(cursor.getUTCDay())) continue;
    const day = cursor.toISOString().slice(0, 10);
    for (const time of startTimes) {
      const startsAt = new Date(`${day}T${time}:00+09:00`);
      plan.push({
        start: startsAt.toISOString(),
        end: new Date(startsAt.getTime() + durationMinutes * 60_000).toISOString()
      });
    }
  }

  return plan;
}

async function createRecurringStudentBookings(body: Record<string, unknown>, req: ApiRequest, res: ApiResponse) {
  await assertTutor(getBearerToken(req.headers));
  const studentId = cleanText(body.studentId).toUpperCase();
  const email = cleanText(body.email).toLowerCase();
  const lessonKind = cleanText(body.lessonKind) === "english" ? "english" : "japanese";
  const lessonMenuId = cleanText(body.lessonMenuId);
  const note = cleanText(body.note) || "運営管理用予約枠";
  const startDate = dateOnly(body.startDate);
  const endDate = dateOnly(body.endDate);
  const weekdays = recurringWeekdays(body.weekdays);
  const startTimes = recurringStartTimes(body.startTimes);
  const durationMinutes = Math.floor(Number(body.durationMinutes));

  if (!/^[A-Z0-9_-]{3,40}$/.test(studentId) || !emailPattern.test(email)) {
    return res.status(400).json({ message: "Student IDとメールアドレスを確認してください。" });
  }
  if (!startDate || !endDate || !lessonMenuId || weekdays.length === 0 || startTimes.length === 0 || ![25, 50, 75].includes(durationMinutes)) {
    return res.status(400).json({ message: "定期予約の条件を確認してください。" });
  }

  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  const daySpan = Math.floor((end.getTime() - start.getTime()) / 86_400_000);
  if (daySpan < 0 || daySpan > 366) {
    return res.status(400).json({ message: "定期予約の期間は開始日から366日以内で指定してください。" });
  }

  const plan = buildRecurringBookingPlan(startDate, endDate, weekdays, startTimes, durationMinutes);
  if (plan.length === 0 || plan.length > 1000) {
    return res.status(400).json({ message: "作成する予約枠は1件以上1000件以内にしてください。" });
  }

  const serviceClient = await createServiceClient();
  const { data: student, error: studentError } = await serviceClient
    .from("students")
    .select("id,student_id,email")
    .eq("student_id", studentId)
    .eq("email", email)
    .maybeSingle();
  if (studentError) throw studentError;
  if (!student) return res.status(404).json({ message: "Student IDとメールアドレスが一致する生徒が見つかりません。" });

  const windowStart = plan[0].start;
  const windowEnd = plan.reduce((latest, slot) => slot.end > latest ? slot.end : latest, plan[0].end);
  const [existingBookingsResult, reservationsResult] = await Promise.all([
    serviceClient
      .from("bookings")
      .select("id,requested_slot,status")
      .eq("student_id", student.id)
      .neq("status", "cancelled")
      .gte("requested_slot", windowStart)
      .lt("requested_slot", windowEnd),
    serviceClient
      .from("calendar_reservations")
      .select("source_type,source_id,starts_at,ends_at,status")
      .eq("status", "active")
      .lt("starts_at", windowEnd)
      .gt("ends_at", windowStart)
  ]);
  if (existingBookingsResult.error) throw existingBookingsResult.error;
  if (reservationsResult.error) throw reservationsResult.error;

  const existingByStart = new Map((existingBookingsResult.data ?? []).map((booking: Record<string, unknown>) => [
    new Date(String(booking.requested_slot)).toISOString(),
    String(booking.id)
  ]));
  const existingBookingIds = new Set(existingByStart.values());
  const activeReservations = (reservationsResult.data ?? []).filter((reservation: Record<string, unknown>) => (
    !existingBookingIds.has(String(reservation.source_id))
  ));
  const pendingPlan = plan.filter((slot) => !existingByStart.has(slot.start));
  if (pendingPlan.some(s => overlapsWeeklyBlock(Date.parse(s.start), Date.parse(s.end)))) return res.status(409).json({ message: "予定ブロックと重なるため予約できません。" });
  const conflicts = pendingPlan.filter((slot) => activeReservations.some((reservation: Record<string, unknown>) => (
    new Date(String(reservation.starts_at)).getTime() < new Date(slot.end).getTime()
    && new Date(String(reservation.ends_at)).getTime() > new Date(slot.start).getTime()
  )));

  if (conflicts.length > 0) {
    return res.status(409).json({
      message: `${conflicts.length}件の枠が既存予約と重複しています。登録前に予約カレンダーを確認してください。`,
      conflicts: conflicts.map((slot) => slot.start)
    });
  }

  if (pendingPlan.length === 0) {
    return res.status(200).json({
      message: "対象の定期予約はすべて登録済みです。",
      totalPlanned: plan.length,
      created: 0,
      alreadyExisting: plan.length
    });
  }

  const { randomUUID } = await import("node:crypto");
  const requestedAt = new Date().toISOString();
  const bookingRows = pendingPlan.map((slot) => ({
    id: randomUUID(),
    student_id: student.id,
    lesson_kind: lessonKind,
    lesson_menu_id: lessonMenuId,
    requested_at: requestedAt,
    requested_slot: slot.start,
    timezone: "Asia/Tokyo",
    status: "approved",
    note,
    created_at: requestedAt,
    updated_at: requestedAt
  }));
  const { error: bookingInsertError } = await serviceClient.from("bookings").insert(bookingRows);
  if (bookingInsertError) throw bookingInsertError;

  const reservationRows = bookingRows.map((booking, index) => ({
    source_type: "learning",
    source_id: booking.id,
    starts_at: pendingPlan[index].start,
    ends_at: pendingPlan[index].end,
    status: "active",
    owner_student_id: student.id,
    created_at: requestedAt,
    updated_at: requestedAt
  }));
  const { error: reservationInsertError } = await serviceClient.from("calendar_reservations").insert(reservationRows);
  if (reservationInsertError) {
    const { error: rollbackError } = await serviceClient.from("bookings").delete().in("id", bookingRows.map((booking) => booking.id));
    if (rollbackError) {
      console.error("Recurring booking rollback failed.", { message: rollbackError.message, bookingCount: bookingRows.length });
    }
    throw reservationInsertError;
  }

  return res.status(200).json({
    message: `${bookingRows.length}件の定期予約を登録しました。`,
    totalPlanned: plan.length,
    created: bookingRows.length,
    alreadyExisting: plan.length - bookingRows.length,
    firstSlot: plan[0].start,
    lastSlot: plan[plan.length - 1].start
  });
}

async function saveStudentZoomLink(body: Record<string, unknown>, req: ApiRequest, res: ApiResponse) {
  await assertTutor(getBearerToken(req.headers));
  const studentId = cleanText(body.studentId).toUpperCase();
  const email = cleanText(body.email).toLowerCase();
  const zoomLink = cleanText(body.zoomLink);
  if (!/^[A-Z0-9_-]{3,40}$/.test(studentId) || !emailPattern.test(email)) {
    return res.status(400).json({ message: "Student IDとメールアドレスを確認してください。" });
  }
  if (zoomLink && !/^https:\/\//i.test(zoomLink)) {
    return res.status(400).json({ message: "受講リンクはhttps://から入力してください。" });
  }

  const serviceClient = await createServiceClient();
  const { data, error } = await serviceClient
    .from("students")
    .update({ zoom_link: zoomLink || null, updated_at: new Date().toISOString() })
    .eq("student_id", studentId)
    .eq("email", email)
    .select("id,student_id,email,zoom_link")
    .maybeSingle();
  if (error) {
    if (/zoom_link/i.test(error.message)) {
      return res.status(409).json({ message: "Supabaseのstudentsテーブルへzoom_link列を追加してください。" });
    }
    throw error;
  }
  if (!data) return res.status(404).json({ message: "対象の生徒が見つかりません。" });
  return res.status(200).json({ message: "受講リンクを保存しました。", student: data });
}

async function deleteStudent(body: Record<string, unknown>, req: ApiRequest, res: ApiResponse) {
  await assertTutor(getBearerToken(req.headers));
  const studentId = cleanText(body.studentId).toUpperCase();
  if (!/^[A-Z0-9_-]{3,40}$/.test(studentId) || cleanText(body.confirmStudentId).toUpperCase() !== studentId) {
    return res.status(400).json({ message: "削除対象のStudent IDを確認してください。" });
  }

  const serviceClient = await createServiceClient();
  const { data: student, error: findError } = await serviceClient
    .from("students")
    .select("id,auth_user_id,student_id,email,name")
    .eq("student_id", studentId)
    .maybeSingle();
  if (findError) throw findError;
  if (!student) return res.status(404).json({ message: "削除対象の生徒が見つかりません。" });

  if (student.auth_user_id) {
    const { error: authError } = await serviceClient.auth.admin.deleteUser(String(student.auth_user_id));
    if (authError) throw authError;
  }
  const { error: deleteError } = await serviceClient.from("students").delete().eq("id", student.id);
  if (deleteError) throw deleteError;
  return res.status(200).json({ message: `${studentId}と関連データを削除しました。`, deletedStudent: { studentId, email: student.email } });
}

async function saveAvailability(body: Record<string, unknown>, req: ApiRequest, res: ApiResponse) {
  await assertTutor(getBearerToken(req.headers));
  const values = Array.isArray(body.slots) ? body.slots : [];
  const slots = values.map(normalizeAvailability).filter((slot): slot is AvailabilityInput => Boolean(slot));
  if (slots.length === 0 || slots.length > 500) return res.status(400).json({ message: "有効な空き枠を入力してください。" });
  const serviceClient = await createServiceClient();
  const inserted: unknown[] = [];
  for (const slot of slots) {
    const { data: existing, error: findError } = await serviceClient
      .from("availability_slots")
      .select("id,starts_at,ends_at,timezone,delivery_mode,note")
      .eq("starts_at", slot.start)
      .eq("ends_at", slot.end)
      .eq("delivery_mode", slot.deliveryMode)
      .maybeSingle();
    if (findError) throw findError;
    if (existing) {
      inserted.push(existing);
      continue;
    }
    const { data, error } = await serviceClient.from("availability_slots").insert({
      starts_at: slot.start,
      ends_at: slot.end,
      timezone: slot.timezone,
      delivery_mode: slot.deliveryMode,
      note: slot.note || null
    }).select("id,starts_at,ends_at,timezone,delivery_mode,note").single();
    if (error) throw error;
    inserted.push(data);
  }
  return res.status(200).json({ message: `${inserted.length}件の空き枠を保存しました。`, slots: inserted });
}

async function deleteAvailability(body: Record<string, unknown>, req: ApiRequest, res: ApiResponse) {
  await assertTutor(getBearerToken(req.headers));
  const slotId = cleanText(body.slotId);
  if (!slotId) return res.status(400).json({ message: "空き枠IDが必要です。" });
  const serviceClient = await createServiceClient();
  const { data, error } = await serviceClient
    .from("availability_slots")
    .delete()
    .eq("id", slotId)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json({ message: "空き枠が見つかりません。画面を更新して再度お試しください。" });
  const { data: remainingSlots, error: listError } = await serviceClient
    .from("availability_slots")
    .select("id,starts_at,ends_at,timezone,delivery_mode,note")
    .order("starts_at", { ascending: true });
  if (listError) throw listError;
  return res.status(200).json({ message: "空き枠を削除しました。", slots: remainingSlots ?? [] });
}

async function generateStudentId(serviceClient: Awaited<ReturnType<typeof createServiceClient>>) {
  for (let index = 0; index < 30; index += 1) {
    const studentId = `STU-${Math.floor(100000 + Math.random() * 900000)}`;
    const { data, error } = await serviceClient.from("students").select("id").eq("student_id", studentId).maybeSingle();
    if (error) throw error;
    if (!data) return studentId;
  }
  throw new Error("Student ID generation failed.");
}

async function findOrCreateStudent(serviceClient: Awaited<ReturnType<typeof createServiceClient>>, email: string, name: string) {
  const { data: existing, error: findError } = await serviceClient.from("students").select("id,student_id,email,name").eq("email", email).maybeSingle();
  if (findError) throw findError;
  if (existing) {
    return existing;
  }
  const studentId = await generateStudentId(serviceClient);
  const { data, error } = await serviceClient.from("students").insert({ student_id: studentId, email, name: name || email.split("@")[0], provider: "email" }).select("id,student_id,email,name").single();
  if (error) throw error;
  return data;
}

function purchaseOfferCopy(offer: PurchaseOfferRecord) {
  const total = formatMoney(Number(offer.total_amount), offer.currency);
  const link = offer.payment_link;
  if (offer.display_language === "en") {
    return {
      subject: "Lesson package purchase information",
      text: `${offer.students.name || offer.students.email},\n\nYour lesson package purchase information is ready.\n\nPackage: ${offer.package_label}\nDuration: ${offer.duration_minutes} minutes\nLessons: ${offer.quantity}\nSelling price: ${total}\nPayment: ${offer.payment_method}\nPayment link: ${link}\n\nAfter completing payment, please reply to this email. Your package will be added after payment is confirmed.`,
      receiptLabel: "Receipt"
    };
  }
  if (offer.display_language === "zh-Hant") {
    return {
      subject: "課程套組購買資訊",
      text: `${offer.students.name || offer.students.email} 您好：\n\n以下是您的課程套組購買資訊。\n\n套組：${offer.package_label}\n時長：${offer.duration_minutes}分鐘\n堂數：${offer.quantity}\n售價：${total}\n付款方式：${offer.payment_method}\n付款連結：${link}\n\n完成付款後請回覆此郵件。確認入帳後，課程堂數將加入您的帳戶。`,
      receiptLabel: "收據"
    };
  }
  return {
    subject: "レッスンパッケージ購入のご案内",
    text: `${offer.students.name || offer.students.email} 様\n\nレッスンパッケージの購入内容と決済方法をご案内します。\n\nパッケージ：${offer.package_label}\n時間：${offer.duration_minutes}分\n回数：${offer.quantity}回\n販売価格：${total}\n決済方法：${offer.payment_method}\n決済リンク：${link}\n\nお支払い完了後、このメールへご返信ください。入金確認後、レッスン回数をアカウントへ反映します。`,
    receiptLabel: "領収書"
  };
}

async function sendPurchaseOffer(body: Record<string, unknown>, req: ApiRequest, res: ApiResponse) {
  await assertTutor(getBearerToken(req.headers));
  const email = cleanText(body.email).toLowerCase();
  const name = cleanText(body.name);
  const lessonKind = cleanText(body.lessonKind) === "english" ? "english" : "japanese";
  const lessonMenuId = cleanText(body.lessonMenuId);
  const packageLabel = cleanText(body.packageLabel);
  const durationMinutes = Number(body.durationMinutes) === 25 ? 25 : 50;
  const quantity = Number(body.quantity);
  const currency = cleanText(body.currency);
  if (currency !== "JPY" && currency !== "USD") return res.status(400).json({ message: "通貨を指定してください。" });
  const unitPrice = Number(body.unitPrice);
  const paymentMethod = cleanText(body.paymentMethod);
  const paymentLink = cleanText(body.paymentLink);
  const receiptRequested = body.receiptRequested === true;
  const receiptName = cleanText(body.receiptName);
  const displayLanguage = cleanText(body.displayLanguage) === "en" ? "en" : cleanText(body.displayLanguage) === "zh-Hant" ? "zh-Hant" : "ja";
  const bank = paymentMethod === "BankTransfer";
  const instructions = cleanText(body.transferInstructions);
  if (bank && (!instructions || instructions.length > 2000 || !Number.isInteger(unitPrice) || typeof body.unitPrice !== "number")) return res.status(400).json({ message: "銀行振込の単価と振込先を確認してください。" });
  if (!emailPattern.test(email) || !lessonMenuId || !packageLabel || !Number.isInteger(quantity) || quantity < 1 || quantity > 100 || !Number.isFinite(unitPrice) || unitPrice < 0 || (currency === "USD" && unitPrice > 100) || (currency === "JPY" && unitPrice > 30_000) || (!bank && (paymentMethod !== "PayPay" || !/^https:\/\//i.test(paymentLink) || isPayPalPaymentLink(paymentLink))) || !isPaymentCurrencySupported(paymentMethod, currency)) {
    return res.status(400).json({ message: "生徒情報、パッケージ内容、決済リンクを確認してください。" });
  }
  const serviceClient = await createServiceClient();
  const student = await findOrCreateStudent(serviceClient, email, name);
  const offerId = `LPO-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`;
  const exactTotal = unitPrice * quantity;
  const pricing = bank ? { basePrice: exactTotal, paymentAdjustedPrice: exactTotal, variableProcessingRate: 0, pricingReferenceRate: 0, finalCustomerPrice: exactTotal } : purchasePricing(unitPrice, quantity, currency, "PayPay");
  const offerInsert = {
    offer_id: offerId,
    student_id: student.id,
    lesson_kind: lessonKind,
    lesson_menu_id: lessonMenuId,
    package_label: packageLabel,
    duration_minutes: durationMinutes,
    quantity,
    currency,
    unit_price: unitPrice,
    base_price: pricing.basePrice,
    payment_adjusted_price: pricing.paymentAdjustedPrice,
    variable_processing_rate: pricing.variableProcessingRate,
    pricing_reference_rate: pricing.pricingReferenceRate,
    final_customer_price: pricing.finalCustomerPrice,
    total_amount: pricing.finalCustomerPrice,
    payment_method: paymentMethod,
    payment_link: bank ? null : paymentLink,
    receipt_requested: receiptRequested,
    receipt_name: receiptRequested ? (receiptName || name || email) : null,
    display_language: displayLanguage,
    status: "pending_payment"
  };
  let insertResult = await serviceClient.from("lesson_purchase_offers")
    .insert(offerInsert)
    .select("*,students(id,student_id,email,name)")
    .single();
  if (insertResult.error && /base_price|payment_adjusted_price|variable_processing_rate|pricing_reference_rate|final_customer_price/i.test(insertResult.error.message)) {
    console.warn("Payment pricing detail columns are not installed; falling back to the legacy purchase-offer schema.", {
      code: insertResult.error.code,
      offerId
    });
    const {
      base_price: _basePrice,
      payment_adjusted_price: _paymentAdjustedPrice,
      variable_processing_rate: _variableProcessingRate,
      pricing_reference_rate: _pricingReferenceRate,
      final_customer_price: _finalCustomerPrice,
      ...legacyOfferInsert
    } = offerInsert;
    insertResult = await serviceClient.from("lesson_purchase_offers")
      .insert(legacyOfferInsert)
      .select("*,students(id,student_id,email,name)")
      .single();
  }
  if (insertResult.error) throw insertResult.error;
  const offer = insertResult.data as PurchaseOfferRecord;
  const copy = bank ? tutorBankOfferEmail({ language: displayLanguage, name: student.name || email, studentId: student.student_id, course: packageLabel, duration: durationMinutes, quantity, currency, unitPrice, instructions }) : { ...purchaseOfferCopy(offer), html: undefined };
  const tutorEmail = tutorNotificationEmail.trim().toLowerCase();
  try {
    await sendEmail({
      to: email,
      bcc: tutorEmail !== email ? tutorEmail : undefined,
      replyTo: tutorEmail,
      subject: copy.subject,
      text: copy.text,
      html: copy.html ?? learningEmail(`<p>${escapeHtml(copy.text).replace(/\n/g, "<br />")}</p>`)
    });
  } catch (mailError) {
    const { error: rollbackError } = await serviceClient.from("lesson_purchase_offers").delete().eq("id", offer.id);
    if (rollbackError) {
      console.error("Failed to roll back undelivered purchase offer.", {
        offerId: offer.offer_id,
        message: rollbackError.message
      });
    }
    throw mailError;
  }
  return res.status(200).json({ message: "購入案内を送信しました。", offer });
}

function buildReceiptHtml(offer: PurchaseOfferRecord) {
  const receiptName = offer.receipt_name || offer.students.name || offer.students.email;
  const total = formatMoney(Number(offer.total_amount), offer.currency);
  const copy = offer.display_language === "en"
    ? { title: "RECEIPT", recipient: "Received from", amount: "Amount", service: "Description", method: "Payment method", date: "Issue date", issuer: "Issuer", note: "Payment received in full." }
    : offer.display_language === "zh-Hant"
      ? { title: "收據", recipient: "付款人", amount: "金額", service: "服務內容", method: "付款方式", date: "開立日期", issuer: "開立人", note: "上述款項已收訖。" }
      : { title: "領収書", recipient: "宛名", amount: "金額", service: "但し書き", method: "支払方法", date: "発行日", issuer: "発行者", note: "上記金額を正に領収いたしました。" };
  const serviceDescription = `${offer.package_label} ${offer.duration_minutes}分 × ${offer.quantity}回`;
  return `<!doctype html><html lang="${offer.display_language}"><head><meta charset="utf-8"><title>${copy.title} ${offer.offer_id}</title><style>body{font-family:'Yu Gothic','游ゴシック',YuGothic,Meiryo,sans-serif;color:#111827;margin:48px}.receipt{max-width:760px;margin:auto;border:1px solid #94a3b8;padding:40px}.brand{color:#0f2742;font-size:14px}.title{text-align:center;font-size:30px;margin:18px 0 34px}.amount{font-size:24px;font-weight:700;border-bottom:2px solid #0f2742;padding:8px 0}dl{display:grid;grid-template-columns:150px 1fr;gap:12px;margin:30px 0}dt{color:#475569}dd{margin:0}.footer{margin-top:42px;border-top:1px solid #cbd5e1;padding-top:18px}.id{font-size:12px;color:#64748b}</style></head><body><main class="receipt"><p class="brand">Leo de Noir / Workaholic Owl</p><h1 class="title">${copy.title}</h1><p class="id">No. ${escapeHtml(offer.offer_id)}</p><dl><dt>${copy.recipient}</dt><dd>${escapeHtml(receiptName)}</dd><dt>${copy.amount}</dt><dd class="amount">${escapeHtml(total)}</dd><dt>${copy.service}</dt><dd>${escapeHtml(serviceDescription)}</dd><dt>${copy.method}</dt><dd>${escapeHtml(offer.payment_method)}</dd><dt>${copy.date}</dt><dd>${escapeHtml(new Date().toLocaleDateString(offer.display_language === "ja" ? "ja-JP" : offer.display_language === "zh-Hant" ? "zh-TW" : "en-US", { timeZone: "Asia/Tokyo" }))}</dd><dt>${copy.issuer}</dt><dd>Leo de Noir / Workaholic Owl<br>運営者：請井 悠貴子<br>${tutorNotificationEmail}</dd></dl><p>${copy.note}</p><div class="footer">https://leodenoir.com</div></main></body></html>`;
}

async function markOfferPaid(body: Record<string, unknown>, req: ApiRequest, res: ApiResponse) {
  await assertTutor(getBearerToken(req.headers));
  const offerId = cleanText(body.offerId);
  if (!offerId) return res.status(400).json({ message: "購入案内IDが必要です。" });
  const serviceClient = await createServiceClient();
  const { data, error } = await serviceClient.from("lesson_purchase_offers").select("*,students(id,student_id,email,name)").eq("id", offerId).single();
  if (error) throw error;
  const offer = data as PurchaseOfferRecord;
  const { data: granted, error: grantError } = await serviceClient.rpc("confirm_lesson_purchase", { p_offer_id: offer.id });
  if (grantError) throw grantError;
  const { data: confirmed, error: confirmedError } = await serviceClient.from("lesson_purchase_offers")
    .select("*,students(id,student_id,email,name)").eq("id", offer.id).single();
  if (confirmedError) throw confirmedError;
  if (granted !== true) return res.status(200).json({ message: "入金確認済みです。回数の追加付与は行いません。", offer: confirmed });
  try {
    const receiptHtml = offer.receipt_requested ? buildReceiptHtml(offer) : "";
    const copy = purchaseOfferCopy(offer);
    const studentText = offer.display_language === "en"
      ? `Payment has been confirmed for ${offer.package_label}. ${offer.quantity} lesson credits have been added to your account.${offer.receipt_requested ? " Your receipt is attached." : ""}`
      : offer.display_language === "zh-Hant"
        ? `已確認 ${offer.package_label} 的付款，${offer.quantity} 堂課已加入您的帳戶。${offer.receipt_requested ? "收據已附於本郵件。" : ""}`
        : `${offer.package_label}の入金を確認しました。${offer.quantity}回分をアカウントへ反映しました。${offer.receipt_requested ? "領収書を添付しています。" : ""}`;
    await sendEmail({
      to: offer.students.email,
      replyTo: tutorNotificationEmail,
      subject: offer.display_language === "en" ? "Payment confirmed" : offer.display_language === "zh-Hant" ? "付款確認完成" : "レッスンパッケージの入金を確認しました",
      text: studentText,
      html: renderEmailHtml(`<p>${escapeHtml(studentText)}</p>`),
      attachments: receiptHtml ? [{ filename: `receipt-${offer.offer_id}.html`, content: Buffer.from(receiptHtml, "utf8").toString("base64") }] : undefined
    });
    await sendEmail({
      to: tutorNotificationEmail,
      replyTo: offer.students.email,
      subject: "購入代金の入金確認が完了しました",
      text: `購入案内ID: ${offer.offer_id}\n生徒: ${offer.students.name || ""} (${offer.students.email})\nパッケージ: ${offer.package_label}\n回数: ${offer.quantity}回\n合計: ${formatMoney(Number(offer.total_amount), offer.currency)}\n領収書: ${offer.receipt_requested ? "送信済み" : "希望なし"}`,
      html: renderEmailHtml(`<p>購入案内ID: ${escapeHtml(offer.offer_id)}<br>生徒: ${escapeHtml(offer.students.name || "")} (${escapeHtml(offer.students.email)})<br>パッケージ: ${escapeHtml(offer.package_label)}<br>回数: ${offer.quantity}回<br>合計: ${escapeHtml(formatMoney(Number(offer.total_amount), offer.currency))}<br>領収書: ${offer.receipt_requested ? "送信済み" : "希望なし"}</p>`)
    });
    const { data: updated, error: updateError } = await serviceClient.from("lesson_purchase_offers").update({
      receipt_sent_at: offer.receipt_requested ? new Date().toISOString() : null,
      updated_at: new Date().toISOString()
    }).eq("id", offer.id).select("*,students(id,student_id,email,name)").single();
    if (updateError) throw updateError;
    return res.status(200).json({ message: "入金確認・回数付与と通知が完了しました。", offer: updated, receiptLabel: copy.receiptLabel });
  } catch (mailError) {
    console.error("Purchase credits confirmed but notification failed.", { offerId: offer.offer_id });
    return res.status(200).json({
      message: "入金確認と回数付与は完了しましたが、確認メールまたは領収書の送信に失敗しました。講師から別途ご連絡ください。回数を再付与しないでください。",
      offer: confirmed,
      notificationFailed: true
    });
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") {
      const mode = queryValue(req.query?.mode);
      if (mode === "availability") return await listAvailability(res);
      if (mode === "reviews") return await listApprovedReviews(res);
      if (mode === "news") return res.status(200).json(await readNews(await createServiceClient()));
      if (mode === "admin") return await listAdmin(req, res);
      return res.status(400).json({ message: "Unknown mode." });
    }
    if (req.method !== "POST") {
      res.setHeader("Allow", "GET, POST");
      return res.status(405).json({ message: "Method Not Allowed" });
    }
    const body = normalizeBody(req.body);
    const action = cleanText(body.action);
    if (action === "admin-login") return await loginTutor(body, res);
    if (["create-news", "update-news", "delete-news"].includes(action)) {
      await assertTutor(getBearerToken(req.headers));
      const result = await writeNews(await createServiceClient(), body);
      return res.status(result.status).json(result);
    }
    if (action === "submit-review") return await submitLessonReview(body, res);
    if (action === "request-bookings") return await requestStudentBookings(body, req, res);
    if (action === "request-booking-change") return await requestStudentBookingChange(body, req, res);
    if (action === "update-booking-status") return await updateAdminBooking(body, req, res);
    if (action === "mark-lesson-note-sent") return await markLessonNoteSent(body, req, res);
    if (action === "approve-review") return await approveLessonReview(body, req, res);
    if (action === "save-availability") return await saveAvailability(body, req, res);
    if (action === "delete-availability") return await deleteAvailability(body, req, res);
    if (action === "find-auth-student-by-email") return await findAuthStudentByEmail(body, req, res);
    if (action === "find-student-by-id") return await findStudentById(body, req, res);
    if (action === "find-auth-student-by-id") return await findAuthStudentById(body, req, res);
    if (action === "upsert-student") return await upsertStudent(body, req, res);
    if (action === "grant-paid-package") return await grantPaidPackage(body, req, res);
    if (action === "create-recurring-student-bookings") return await createRecurringStudentBookings(body, req, res);
    if (action === "save-student-zoom-link") return await saveStudentZoomLink(body, req, res);
    if (action === "delete-student") return await deleteStudent(body, req, res);
    if (action === "send-purchase-offer") return await sendPurchaseOffer(body, req, res);
    if (action === "mark-offer-paid") return await markOfferPaid(body, req, res);
    return res.status(400).json({ message: "Unknown action." });
  } catch (error) {
    const message = errorMessage(error);
    console.error("Learning API failed.", { message });
    if (message === "Unauthorized") return res.status(401).json({ message: "Unauthorized" });
    if (message === "Mail configuration is missing." || message === "Mail configuration is invalid.") {
      return res.status(500).json({ message: "メール送信設定に問題があります。管理者が設定を確認してください。" });
    }
    if (message === "Failed to send email.") {
      return res.status(502).json({ message: "メール送信サービスでエラーが発生しました。時間をおいて再度お試しください。" });
    }
    if (message === "Resend testing domain restriction.") {
      return res.status(502).json({ message: "Resendの送信元がテスト用ドメインのため、生徒のメールアドレスへ送信できません。leodenoir.comのドメイン認証と送信元設定を確認してください。" });
    }
    return res.status(500).json({ message: "処理を完了できませんでした。時間をおいて再度お試しください。" });
  }
}
