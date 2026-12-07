import { LOCALE } from "@/config/locale";
import type { Store } from "@/lib/validation";
import { createTranslator, type Translator } from "@/i18n/translate";

/** Labels default to English (back office, tests); pages pass their translator. */
const ENGLISH = createTranslator("en", {});

/** Day names, indexed like Date#getDay (0 = Sunday). */
export const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

/** "20:00" → "8pm", "10:30" → "10:30am". */
export function formatTime(hhmm: string, t: Translator = ENGLISH): string {
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  // Arabic: "10 ص" / "8 م" (Western digits, like the rest of the site).
  const suffix = t.locale === "ar" ? (h >= 12 ? " م" : " ص") : h >= 12 ? "pm" : "am";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${hour}${suffix}` : `${hour}:${String(m).padStart(2, "0")}${suffix}`;
}

/** Day of week (0 = Sunday) and minutes since midnight in the store's own time zone. */
export function localTime(now: Date, timeZone: string): { day: number; minutes: number } {
  const parts = new Intl.DateTimeFormat(LOCALE, {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return {
    day: WEEKDAY_INDEX[get("weekday")] ?? 0,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

const toMinutes = (hhmm: string) => {
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export interface OpenStatus {
  open: boolean;
  label: string;
}

interface Range {
  open: string;
  close: string;
}

/** A one-off change for one local date (merchant locations; Texora stores have none). */
export interface SpecialHours {
  date: string;
  closed: boolean;
  open?: string | undefined;
  close?: string | undefined;
}

/**
 * Anything with weekly hours: Texora stores (one range a day) and merchant
 * locations (up to two ranges a day, plus special dates), D-066.
 */
export interface HoursSource {
  hours: ReadonlyArray<Range & { day: number }>;
  timezone: string;
  status?: Store["status"] | "active" | "archived";
  specialHours?: readonly SpecialHours[];
}

/** YYYY-MM-DD for a date `offset` days from now, in the given time zone. */
function localDate(now: Date, timeZone: string, offset = 0): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(now.getTime() + offset * 86_400_000));
}

/** Ranges for a day, honouring a special-hours entry for that date. */
function rangesFor(source: HoursSource, day: number, date: string): Range[] {
  const special = source.specialHours?.find((s) => s.date === date);
  if (special) {
    return special.closed || !special.open || !special.close
      ? []
      : [{ open: special.open, close: special.close }];
  }
  return source.hours
    .filter((h) => h.day === day)
    .map(({ open, close }) => ({ open, close }))
    .sort((a, b) => toMinutes(a.open) - toMinutes(b.open));
}

/** "Open until 8pm" / "Closed · opens 10am tomorrow", in the location's own time zone. */
export function openStatus(source: HoursSource, now: Date, t: Translator = ENGLISH): OpenStatus {
  if (source.status === "closed") return { open: false, label: t("Permanently closed") };
  if (source.status === "temporarily_closed")
    return { open: false, label: t("Temporarily closed") };

  const { day, minutes } = localTime(now, source.timezone);
  const today = rangesFor(source, day, localDate(now, source.timezone));
  const current = today.find((r) => minutes >= toMinutes(r.open) && minutes < toMinutes(r.close));
  if (current)
    return { open: true, label: t("Open until {time}", { time: formatTime(current.close, t) }) };
  const laterToday = today.find((r) => minutes < toMinutes(r.open));
  if (laterToday)
    return {
      open: false,
      label: t("Closed · opens {time}", { time: formatTime(laterToday.open, t) }),
    };

  for (let offset = 1; offset <= 7; offset += 1) {
    const nextDay = (day + offset) % 7;
    const [first] = rangesFor(source, nextDay, localDate(now, source.timezone, offset));
    if (first) {
      const time = formatTime(first.open, t);
      return {
        open: false,
        label:
          offset === 1
            ? t("Closed · opens {time} tomorrow", { time })
            : t("Closed · opens {time} {day}", { time, day: t(DAY_NAMES[nextDay] ?? "") }),
      };
    }
  }
  return { open: false, label: t("Closed") };
}

/** Opening hours Monday-first for display, e.g. "10am – 1pm, 2pm – 6pm". */
export function weeklyHours(
  source: Pick<HoursSource, "hours">,
  t: Translator = ENGLISH,
): Array<{ day: number; text: string }> {
  return [1, 2, 3, 4, 5, 6, 0].map((day) => {
    const ranges = source.hours
      .filter((x) => x.day === day)
      .sort((a, b) => toMinutes(a.open) - toMinutes(b.open));
    return {
      day,
      text:
        ranges.length > 0
          ? ranges.map((h) => `${formatTime(h.open, t)} – ${formatTime(h.close, t)}`).join(t(", "))
          : t("Closed"),
    };
  });
}

/** Great-circle distance in miles. */
export function distanceMiles(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 3958.8 * Math.asin(Math.sqrt(h));
}

/** A neutral directions link (OpenStreetMap); no maps key or third-party script needed. */
export function directionsUrl(store: Pick<Store, "geo">): string {
  const { lat, lng } = store.geo;
  return `https://www.openstreetmap.org/directions?to=${lat}%2C${lng}#map=16/${lat}/${lng}`;
}
