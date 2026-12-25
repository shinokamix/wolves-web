const MINUS = '\u2212';

const intRubFormatter = new Intl.NumberFormat('ru-RU', {
  maximumFractionDigits: 0,
});

const exactRubFormatter = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const shortDateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
});

export function formatRub(kopecks: number): string {
  const sign = kopecks < 0 ? MINUS : '';
  const absRub = Math.round(Math.abs(kopecks) / 100);
  return `${sign}${intRubFormatter.format(absRub)}\u00a0₽`;
}

export function formatRubExact(kopecks: number): string {
  const sign = kopecks < 0 ? MINUS : '';
  const absRub = Math.abs(kopecks) / 100;
  return `${sign}${exactRubFormatter.format(absRub)}\u00a0₽`;
}

export function formatDateRange(startIso: string, endIso: string): string {
  const start = new Date(`${startIso}T00:00:00`);
  const end = new Date(`${endIso}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${startIso} — ${endIso}`;
  }
  const year = end.getFullYear();
  if (startIso === endIso) {
    return `${shortDateFormatter.format(start)} ${year}`;
  }
  if (start.getFullYear() !== year) {
    return `${shortDateFormatter.format(start)} ${start.getFullYear()} – ${shortDateFormatter.format(end)} ${year}`;
  }
  return `${shortDateFormatter.format(start)} – ${shortDateFormatter.format(end)} ${year}`;
}

export function formatMargin(value: number | null | undefined) {
  return value == null ? '—' : value.toLocaleString('ru-RU', { maximumFractionDigits: 2 }) + ' %';
}
