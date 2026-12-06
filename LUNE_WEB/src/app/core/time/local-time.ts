export function localDate(moment: Date | string | number = Date.now()): string {
  const d = new Date(moment);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function dayStart(date: string): string {
  return `${date}T00:00:00`;
}

export function addDays(date: string, days: number): string {
  const moment = new Date(dayStart(date));
  moment.setDate(moment.getDate() + days);
  return localDate(moment);
}

export function addMinutes(moment: string, minutes: number): string {
  return new Date(Date.parse(moment) + minutes * 60_000).toISOString();
}

export function toUtcIso(moment: string): string {
  return new Date(moment).toISOString().replace('.000Z', 'Z');
}

export function hhmm(moment: string): string {
  const d = new Date(moment);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function utcTimeToLocal(time: string): string {
  return shiftTime(time, -new Date().getTimezoneOffset());
}

export function localTimeToUtc(time: string): string {
  return shiftTime(time, new Date().getTimezoneOffset());
}

function shiftTime(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number);
  const total = (((h * 60 + m + minutes) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}
