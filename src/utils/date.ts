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

//"Requested 5m ago"
export function timeAgo(iso: string): string {
    const diff = Math.max(0, Date.now() - new Date(iso).getTime());
    const m = Math.floor(diff / 60000);
    if (m < 60) return `Requested ${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `Requested ${h}h ago`;
    return `Requested ${Math.floor(h / 24)}d ago`;
}
