export function learningEmail(content: string) {
  return `<div style="background:#eef2f6;padding:20px 8px;font:15px/1.75 'Yu Gothic','游ゴシック',Meiryo,sans-serif;color:#172b38"><table role="presentation" width="100%" align="center" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fff;border:1px solid #d2dade"><tr><td style="background:#102a43;color:#fff;padding:18px 24px">Leo de Noir Learning</td></tr><tr><td style="padding:24px">${content}<p style="border-top:1px solid #d2dade;padding-top:15px">Leo de Noir Learning</p></td></tr></table></div>`;
}

export type LessonNoteEmailDetails = {
  studentName: string;
  bookingId: string;
  lessonName: string;
  dateTime: string;
  note: string;
};

function escapeEmailText(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function lessonNoteEmail({ studentName, bookingId, lessonName, dateTime, note }: LessonNoteEmailDetails) {
  const safeNote = escapeEmailText(note).replace(/\r\n?|\n/g, "<br />");
  return `<!doctype html>
<html lang="ja"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>レッスンノート</title></head>
<body style="margin:0;padding:0;background:#f1f4f6;color:#142334;font-family:'Yu Gothic','游ゴシック',YuGothic,Meiryo,Arial,sans-serif;font-size:15px;line-height:1.8;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#f1f4f6;"><tr><td align="center" style="padding:28px 12px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;max-width:600px;background:#ffffff;border:1px solid #d6dfe4;">
      <tr><td style="padding:22px 28px;background:#102a43;color:#ffffff;font-size:16px;font-weight:700;">Leo de Noir <span style="font-weight:400;color:#d8bd83;">Learning</span></td></tr>
      <tr><td style="height:4px;background:#bd9858;font-size:1px;line-height:1px;">&nbsp;</td></tr>
      <tr><td style="padding:30px 28px 8px;">
        <p style="margin:0 0 7px;color:#806b48;font-size:12px;font-weight:700;">LESSON NOTE</p>
        <h1 style="margin:0;color:#102a43;font-size:24px;line-height:1.4;font-weight:700;">レッスンノート</h1>
        <p style="margin:22px 0 0;">${escapeEmailText(studentName)} 様</p>
        <p style="margin:8px 0 0;">レッスンノートをお送りします。</p>
      </td></tr>
      <tr><td style="padding:18px 28px 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#f5f8fa;border-left:3px solid #bd9858;">
          <tr><td style="padding:14px 18px;color:#536576;font-size:13px;vertical-align:top;white-space:nowrap;">レッスン</td><td style="padding:14px 18px 7px 0;color:#142334;font-weight:700;">${escapeEmailText(lessonName)}</td></tr>
          <tr><td style="padding:0 18px 14px;color:#536576;font-size:13px;vertical-align:top;white-space:nowrap;">日時</td><td style="padding:0 18px 14px 0;color:#142334;">${escapeEmailText(dateTime)}</td></tr>
        </table>
      </td></tr>
      <tr><td style="padding:28px 28px 30px;">
        <h2 style="margin:0 0 12px;color:#102a43;font-size:16px;line-height:1.5;font-weight:700;">今回のレッスンノート</h2>
        <div style="border-top:1px solid #d6dfe4;padding-top:17px;overflow-wrap:anywhere;word-break:break-word;">${safeNote}</div>
      </td></tr>
      <tr><td style="padding:18px 28px;background:#f5f8fa;border-top:1px solid #d6dfe4;color:#536576;font-size:12px;">Leo de Noir Learning<br />予約ID: ${escapeEmailText(bookingId)}</td></tr>
    </table>
  </td></tr></table>
</body></html>`;
}
