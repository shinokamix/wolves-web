const day = 86400000;
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);

function monday(date: string) {
  const time = Date.parse(date);
  return time - ((new Date(time).getUTCDay() + 6) % 7) * day;
}

export function recentWeeks(weeks: number) {
  const thisWeek = monday(iso(Date.now() + 3 * 3600000));
  return { dateFrom: iso(thisWeek - weeks * 7 * day), dateTo: iso(thisWeek - day) };
}

export function customWeeks(from: string, to: string) {
  if (!from || !to || from > to || from < '2024-01-29' || to > recentWeeks(1).dateTo) return null;
  const first = monday(from);
  const last = monday(to);
  if (last - first >= 84 * day) return null;
  return { dateFrom: iso(first), dateTo: iso(last + 6 * day) };
}
