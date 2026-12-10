import { fmt, Translation } from "@/src/localization";

const pad = (n: number) => String(n).padStart(2, "0");

// The backend stores events as Java LocalDateTime (no time zone) and returns them without an offset,
// which `new Date(...)` reads as local time. Send local wall-clock time too, so what the user picks
// is what they see. (Sending toISOString() stored UTC and shifted displayed times by the UTC offset.)
export function toLocalDateTimeString(date: Date): string {
    return (
        `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
        `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
    );
}

// All display formatting takes the app's locale tag (useLanguage().locale), never the device locale,
// so dates follow the language the user chose. Invalid input renders as "—".
function toDate(value: string | Date): Date | null {
    const d = value instanceof Date ? value : new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
}

//"Mon, Jan 5" (short date with weekday)
export function formatShortDate(value: string | Date, locale: string): string {
    const d = toDate(value);
    return d ? d.toLocaleDateString(locale, { weekday: "short", month: "short", day: "numeric" }) : "—";
}

//"3:30 PM"
export function formatTime(value: string | Date, locale: string): string {
    const d = toDate(value);
    return d ? d.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" }) : "—";
}

//"Mon, Jan 5 · 3:30 PM" (event cards)
export function formatEventDate(value: string | Date, locale: string): string {
    return `${formatShortDate(value, locale)} · ${formatTime(value, locale)}`;
}

//"January 5, 2027, 3:30 PM" (event detail)
export function formatDateTime(value: string | Date, locale: string): string {
    const d = toDate(value);
    return d
        ? d.toLocaleString(locale, { year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" })
        : "—";
}

//"1/5/2027" (date picker buttons, admin "joined" date)
export function formatDate(value: string | Date, locale: string): string {
    const d = toDate(value);
    return d ? d.toLocaleDateString(locale, { year: "numeric", month: "numeric", day: "numeric" }) : "—";
}

//"Requested 5m ago"
export function timeAgo(iso: string, t: Translation): string {
    const diff = Math.max(0, Date.now() - new Date(iso).getTime());
    const m = Math.floor(diff / 60000);
    if (m < 60) return fmt(t.participants.requestedMinutesAgo, { count: m });
    const h = Math.floor(m / 60);
    if (h < 24) return fmt(t.participants.requestedHoursAgo, { count: h });
    return fmt(t.participants.requestedDaysAgo, { count: Math.floor(h / 24) });
}
