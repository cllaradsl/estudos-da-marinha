export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayISODate(now: Date = new Date()): string {
  return toISODate(now);
}

export function startOfWeekISO(isoDate: string): string {
  const date = new Date(`${isoDate}T12:00:00`);
  const day = date.getDay(); // 0 = domingo
  date.setDate(date.getDate() - day);
  return toISODate(date);
}

export function addDaysISO(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T12:00:00`);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function isoDayOfWeek(isoDate: string): number {
  return new Date(`${isoDate}T12:00:00`).getDay();
}

export function diffDaysISO(fromIso: string, toIso: string): number {
  const from = new Date(`${fromIso}T12:00:00`).getTime();
  const to = new Date(`${toIso}T12:00:00`).getTime();
  return Math.round((to - from) / 86_400_000);
}

export function weekdayShort(dayIndex: number): string {
  return ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][dayIndex] ?? String(dayIndex);
}
