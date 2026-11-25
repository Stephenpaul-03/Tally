function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validFilterDates(from: string, to: string, today: string): boolean {
  return (!from || (isCalendarDate(from) && from <= today)) &&
    (!to || (isCalendarDate(to) && to <= today && (!from || to > from)));
}

export function firstFilterEndDate(from: string): string | undefined {
  if (!isCalendarDate(from)) return undefined;
  const day = new Date(`${from}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
}
