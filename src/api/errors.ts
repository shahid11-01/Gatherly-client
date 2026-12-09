import { isAxiosError } from "axios";

// Backend ErrorResponse: { status, message, timestamp }. Some endpoints answer with a plain string.
export function getErrorMessage(error: unknown, fallback: string): string {
    if (isAxiosError(error)) {
        const data = error.response?.data;
        if (typeof data === "string" && data.trim()) return data;
        if (data && typeof data === "object" && "message" in data && typeof data.message === "string" && data.message) {
            return data.message;
        }
    }
    return fallback;
}

export function getStatus(error: unknown): number | undefined {
    return isAxiosError(error) ? error.response?.status : undefined;
}

export function isForbidden(error: unknown): boolean {
    return getStatus(error) === 403;
}

// Logs only safe fields. Never log a raw AxiosError: its config carries the Authorization header,
// and request/response bodies may carry passwords or tokens.
export function logError(context: string, error: unknown): void {
    if (!__DEV__) return;
    if (isAxiosError(error)) {
        const method = error.config?.method?.toUpperCase() ?? "";
        console.log(`[${context}] ${method} ${error.config?.url ?? ""} -> ${error.response?.status ?? error.code ?? "network error"}`);
    } else if (error instanceof Error) {
        console.log(`[${context}] ${error.message}`);
    } else {
        console.log(`[${context}] unknown error`);
    }
}
