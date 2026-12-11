// Timing logs for the create-event flow (picker, upload, total). Off by default:
// start Metro with EXPO_PUBLIC_PERF_LOG=1 to turn them on (development builds only).
export const PERF_LOG = __DEV__ && process.env.EXPO_PUBLIC_PERF_LOG === "1";

export function perfNow(): number {
    return Date.now();
}

// "[perf] <label> <ms> ms" plus optional details. Never pass tokens or personal data here.
export function perfLog(label: string, startMs: number, details?: string): void {
    if (!PERF_LOG) return;
    console.log(`[perf] ${label} ${Date.now() - startMs} ms${details ? ` (${details})` : ""} @${new Date().toISOString()}`);
}
