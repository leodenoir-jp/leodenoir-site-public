const hour = 3600000;
const day = 24 * hour;
const rules: Record<number, [number, number, boolean?][]> = {
  0: [[10, 11, true], [11, 12, true], [12, 13, true], [17, 22]], 2: [[13, 19]], 3: [[18, 20]],
  4: [[14, 18]], 5: [[0, 24]]
};

export function weeklyBlocks(date: string) {
  const midnight = Date.parse(date + "T00:00:00+09:00");
  if (!Number.isFinite(midnight) || date < "2026-12-13") return [];
  return (rules[new Date(midnight + 9 * hour).getUTCDay()] ?? []).map(([from, to, learning]) => ({
    start: midnight + from * hour, end: midnight + to * hour, learning, allDay: to - from === 24
  }));
}

export function overlapsWeeklyBlock(start: number, end: number) {
  for (let d = Math.floor((start + 9 * hour) / day) * day; d < end + 9 * hour; d += day) {
    if (weeklyBlocks(new Date(d).toISOString().slice(0, 10)).some(b => start < b.end && end > b.start)) return true;
  }
  return false;
}
