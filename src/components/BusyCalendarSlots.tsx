import { weeklyBlocks } from "../../shared/weeklyBlocks";
export type BusySlot = { start: string; end: string };

export type BusyCalendarRange = {
  key: string;
  start: number;
  end: number;
  block?: { learning?: boolean; allDay: boolean };
  endsAtMidnight: boolean;
};

export function getBusySlotsForDate(slots: BusySlot[], dateKey: string): BusyCalendarRange[] {
  const startOfDay = Date.parse(`${dateKey}T00:00:00+09:00`);
  const endOfDay = startOfDay + 86_400_000;
  const occupied: BusyCalendarRange[] = slots
    .filter((slot) => Date.parse(slot.start) < endOfDay && Date.parse(slot.end) > startOfDay)
    .map((slot) => ({
      key: `${slot.start}-${slot.end}`,
      start: Math.max(startOfDay, Date.parse(slot.start)),
      end: Math.min(endOfDay, Date.parse(slot.end)),
      endsAtMidnight: Date.parse(slot.end) >= endOfDay
    }))
    .sort((a, b) => a.start - b.start);
  const blocks = weeklyBlocks(dateKey);
  const unique = occupied.filter(slot => !blocks.some(b => b.learning && b.start === slot.start && b.end === slot.end));
  return unique.concat(blocks.map(b => ({
    key: "block-" + b.start, start: b.start, end: b.end, endsAtMidnight: b.allDay, block: b
  }))).sort((a, b) => a.start - b.start);
}

export function BusyCalendarSlot({ range, language = "ja" }: {
  range: BusyCalendarRange;
  language?: "ja" | "en" | "zh-Hant";
}) {
  const label = { ja: "予約済", en: "Booked", "zh-Hant": "已預約" }[language];
  const time = (value: number) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(value);
  const timeRange = `${time(range.start)}-${range.endsAtMidnight ? "24:00" : time(range.end)}`;
  if (range.block) {
    if (range.block.learning) return <span className="calendar-booking external-busy">{timeRange} {label}</span>;
    const allDay = { ja: "終日", en: "All day", "zh-Hant": "全天" }[language];
    return <span className="calendar-booking weekly-hold">{range.block.allDay ? allDay : timeRange}<small>block</small></span>;
  }
  return (
    <span className="calendar-booking external-busy" aria-label={`${timeRange} ${label}`}>
      {timeRange}
    </span>
  );
}

export function BusyCalendarSlots({ slots, dateKey, language = "ja" }: {
  slots: BusySlot[]; dateKey: string; language?: "ja" | "en" | "zh-Hant";
}) {
  return <>{getBusySlotsForDate(slots, dateKey).map((range) => (
    <BusyCalendarSlot key={range.key} range={range} language={language} />
  ))}</>;
}
