import { learningEmail } from "./learningEmail.js";

const labels = {
  ja: ["レッスンパッケージのご案内", "様", "レッスン内容とお振込先をご案内します。", "レッスン", "分", "回", "1回あたり", "お振込金額", "お振込先", "ご入金を確認後、下記のStudent IDにレッスン回数を反映します。", "ご不明な点は、このメールにご返信ください。"],
  en: ["Your lesson package", "", "Here are your lesson package and bank transfer details.", "Lessons", " min", " lessons", "Per lesson", "Total due", "Bank transfer details", "Once your payment is confirmed, we will credit the lessons to the Student ID below.", "Please reply to this email with any questions."],
  "zh-Hant": ["課程套組與匯款資訊", "您好", "以下是您的課程內容與匯款資訊。", "課程", "分鐘", "堂", "每堂費用", "匯款總額", "匯款帳戶", "確認入帳後，我們會將堂數加入以下學員帳號。", "如有疑問，請直接回覆此信。"]
};

export function tutorBankOfferEmail(input: {
  language: keyof typeof labels; name: string; studentId: string; course: string; duration: number;
  quantity: number; currency: "JPY" | "USD"; unitPrice: number; instructions: string; schedulingNote?: string;
}) {
  const [subject, honorific, intro, lessons, minutes, times, perLesson, due, bank, paymentNote, closing] = labels[input.language];
  const money = (n: number) => input.currency + " " + n.toLocaleString("en-US");
  const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const greeting = [input.name, honorific].filter(Boolean).join(" ");
  const summary = input.duration + minutes + " × " + input.quantity + times;
  const total = money(input.quantity * input.unitPrice);
  const text = [greeting, intro, input.course, lessons + ": " + summary, perLesson + ": " + money(input.unitPrice), due + ": " + total, bank + ":\n" + input.instructions, paymentNote, "Student ID: " + input.studentId, input.schedulingNote, closing, "Leo de Noir Learning"].filter(Boolean).join("\n\n");
  const html = learningEmail(`<h1 style="font-size:22px;margin-top:0">${subject}</h1><p>${escape(greeting)}</p><p>${intro}</p><div style="border-left:3px solid #486e91;background:#eef3f7;padding:14px 18px"><strong>${escape(input.course)}</strong><br>${summary} · ${perLesson}: ${money(input.unitPrice)}<br>${due}: <strong style="font-size:22px">${total}</strong></div><h2 style="font-size:17px">${bank}</h2><p>${escape(input.instructions).replace(/\r?\n/g,"<br>")}</p><p>${paymentNote}<br>Student ID: ${escape(input.studentId)}</p>${input.schedulingNote ? "<p>" + escape(input.schedulingNote) + "</p>" : ""}<p>${closing}</p>`);
  return { subject, text, html };
}
