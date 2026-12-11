import { isAxiosError } from "axios";

import type { Translation } from "../localization";

// A failed request that did not go through axios (native file upload).
// status undefined = no answer from the server (network error, timeout); code = backend ErrorCode name.
export class UploadError extends Error {
    constructor(
        readonly status: number | undefined,
        readonly code: string | undefined,
        message = status === undefined ? "network error" : `HTTP ${status}`,
    ) {
        super(message);
        this.name = "UploadError";
    }
}

// Backend ErrorResponse body -> its code, if any
export function parseErrorCode(body: string | null | undefined): string | undefined {
    if (!body) return undefined;
    try {
        const data = JSON.parse(body) as { code?: unknown };
        return typeof data.code === "string" && data.code ? data.code : undefined;
    } catch {
        return undefined;
    }
}

// Backend ErrorResponse: { status, message, timestamp, code }. `code` is a stable ErrorCode name
// (e.g. "HOST_CANNOT_REQUEST") that maps to t.errorCodes; `message` is the server's Korean default text
// and is never shown in the app, because it does not follow the chosen language.
export function getErrorCode(error: unknown): string | undefined {
    if (error instanceof UploadError) return error.code;
    if (!isAxiosError(error)) return undefined;
    const data = error.response?.data;
    if (data && typeof data === "object" && "code" in data && typeof data.code === "string" && data.code) {
        return data.code;
    }
    return undefined;
}

// Translated text for the server's error code, or undefined when there is no (known) code.
function codeMessage(error: unknown, t: Translation): string | undefined {
    const code = getErrorCode(error);
    if (!code) return undefined;
    return (t.errorCodes as Record<string, string | undefined>)[code];
}

// User-facing message for a failed action, in the app language:
// the error code's translation, else a network message, else the screen's own `fallback`.
export function getErrorMessage(error: unknown, t: Translation, fallback: string): string {
    const byCode = codeMessage(error, t);
    if (byCode) return byCode;
    if (isAxiosError(error) && !error.response) return t.errors.network;
    if (error instanceof UploadError && error.status === undefined) return t.errors.network;
    return fallback;
}

export function getStatus(error: unknown): number | undefined {
    if (error instanceof UploadError) return error.status;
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
    } else if (error instanceof UploadError) {
        console.log(`[${context}] upload -> ${error.status ?? "network error"} ${error.code ?? ""}`);
    } else if (error instanceof Error) {
        console.log(`[${context}] ${error.message}`);
    } else {
        console.log(`[${context}] unknown error`);
    }
}

export function isNotFound(error: unknown): boolean {
    return getStatus(error) === 404;
}

// Translated, user-facing message for a failed request. The backend's own messages are Korean only,
// so they are never shown: the error code (if any), then the HTTP status picks a message in the app language.
// `fallback` is used for anything else (e.g. 500), and `overrides` lets a screen give a more specific
// text for one status (e.g. 409 on "delete user" = own account or last admin).
export function describeError(
    error: unknown,
    t: Translation,
    fallback: string,
    overrides: Partial<Record<number, string>> = {},
): string {
    if (!isAxiosError(error)) return fallback;
    if (!error.response) return t.errors.network;
    //a known error code is the most specific explanation
    const byCode = codeMessage(error, t);
    if (byCode) return byCode;
    const status = error.response.status;
    const override = overrides[status];
    if (override) return override;
    switch (status) {
        case 400:
        case 413:
            return t.errors.invalid;
        case 403:
            return t.errors.forbidden;
        case 404:
            return t.errors.notFound;
        case 409:
            return t.errors.conflict;
        default:
            return fallback;
    }
}
