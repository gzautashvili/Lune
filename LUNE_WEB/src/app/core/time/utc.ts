export function utcDate(moment: Date): string {
  return moment.toISOString().slice(0, 10);
}

export function dayStart(date: string): string {
  return `${date}T00:00:00Z`;
}

export function addDays(date: string, days: number): string {
  const moment = new Date(dayStart(date));
  moment.setUTCDate(moment.getUTCDate() + days);
  return utcDate(moment);
}

export function addMinutes(moment: string, minutes: number): string {
  return new Date(Date.parse(moment) + minutes * 60_000).toISOString();
}

export function toUtcIso(moment: string): string {
  return new Date(moment).toISOString().replace('.000Z', 'Z');
}

export function hhmm(moment: string): string {
  return new Date(moment).toISOString().slice(11, 16);
}
