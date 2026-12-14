/** Opening hours are always read in Nigerian time. */
export const TIME_ZONE = "Africa/Lagos";
export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export type DayHours = { open: string; close: string; closed: boolean };

export const DEFAULT_HOURS: DayHours[] = DAY_NAMES.map(() => ({ open: "08:00", close: "21:00", closed: false }));

export function isOpenAt(hours: DayHours[], date = new Date()): boolean {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)!.value;

  const today = DAY_NAMES.indexOf(get("weekday"));
  const time = `${get("hour")}:${get("minute")}`;
  const day = hours[today];
  const yesterday = hours[(today + 6) % 7];

  // A closing time earlier than the opening time means "past midnight".
  if (yesterday && !yesterday.closed && yesterday.close < yesterday.open && time < yesterday.close) return true;
  if (!day || day.closed) return false;
  if (day.close < day.open) return time >= day.open;
  return time >= day.open && time < day.close;
}

export function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat("en-NG", { timeZone: TIME_ZONE, dateStyle: "medium", timeStyle: "short" }).format(date);
}
