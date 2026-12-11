import { AxiosError, create, InternalAxiosRequestConfig, isAxiosError } from "axios";

import { API_URL } from "../constants/app";
import { getAccessToken, getRefreshToken, removeTokens, saveAccessToken, saveTokens } from "../utils/tokenStorage";

const TIMEOUT_MS = 10000;
// Image uploads get much longer. On Android React Native turns the axios timeout into OkHttp's total
// call timeout, so the 10 s default cut slow uploads off mid-body: the app saw ERR_NETWORK and the
// server logged "Failed to parse multipart servlet request" (ClientAbortException / EOFException).
// Also the per-photo limit for native uploads (services/imageService.ts).
export const UPLOAD_TIMEOUT_MS = 120000;

// Endpoints the backend leaves open. They must never carry the access token
// (and never trigger a token refresh). Social logins are open on the backend too.
const PUBLIC_PATHS = [
    "/auth/signup",
    "/auth/signin",
    "/auth/refresh",
    "/auth/logout",
    "/google/login",
    "/kakao/login",
];

function normalizePath(url: string | undefined): string {
    if (!url) return "";
    let path = url.startsWith(API_URL) ? url.slice(API_URL.length) : url;
    path = path.split("?")[0];
    return path.startsWith("/") ? path : `/${path}`;
}

export function isPublicPath(url: string | undefined): boolean {
    return PUBLIC_PATHS.includes(normalizePath(url));
}

const api = create({
    baseURL: API_URL,
    timeout: TIMEOUT_MS,
    headers: { "Content-Type": "application/json" },
});

// Separate client without interceptors: used only for /auth/refresh, so a failed refresh
// can never recurse into another refresh.
const refreshClient = create({
    baseURL: API_URL,
    timeout: TIMEOUT_MS,
    headers: { "Content-Type": "application/json" },
});

// ---- session expiry notification (AuthContext subscribes) ----
let sessionExpiredHandler: (() => void) | null = null;

export function setSessionExpiredHandler(handler: (() => void) | null): void {
    sessionExpiredHandler = handler;
}

class SessionExpiredError extends Error {}

// ---- refresh (single flight) ----
let refreshPromise: Promise<string> | null = null;

async function requestNewAccessToken(): Promise<string> {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) throw new SessionExpiredError("No refresh token");

    try {
        // The refresh token goes only to this endpoint, in the body, never as a Bearer token.
        const { data } = await refreshClient.post<unknown>("/auth/refresh", { refreshToken });

        // Backend currently returns the new access token as a plain string;
        // also accept { accessToken, refreshToken? } in case it starts rotating refresh tokens.
        let accessToken: string | undefined;
        let rotatedRefreshToken: string | undefined;
        if (typeof data === "string") {
            accessToken = data.trim();
        } else if (data && typeof data === "object") {
            const body = data as { accessToken?: unknown; refreshToken?: unknown };
            if (typeof body.accessToken === "string") accessToken = body.accessToken;
            if (typeof body.refreshToken === "string") rotatedRefreshToken = body.refreshToken;
        }
        if (!accessToken) throw new SessionExpiredError("Malformed refresh response");

        if (rotatedRefreshToken) await saveTokens(accessToken, rotatedRefreshToken);
        else await saveAccessToken(accessToken);
        return accessToken;
    } catch (error) {
        // The server answered (401 invalid, 500 expired token, ...): the session is over.
        if (isAxiosError(error) && error.response) throw new SessionExpiredError("Refresh rejected");
        // SessionExpiredError, or a network failure: keep the tokens in the latter case so an
        // offline user is not logged out.
        throw error;
    }
}

function refreshAccessToken(): Promise<string> {
    if (!refreshPromise) {
        refreshPromise = requestNewAccessToken()
            .catch(async (error: unknown) => {
                if (error instanceof SessionExpiredError) {
                    await removeTokens();
                    sessionExpiredHandler?.();
                }
                throw error;
            })
            .finally(() => {
                refreshPromise = null;
            });
    }
    return refreshPromise;
}

// ---- helpers ----
function decodeBase64Url(segment: string): string {
    const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
    return atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
}

// True when the JWT is expired (or cannot be read, in which case one refresh attempt is the safe choice).
function isJwtExpired(token: string): boolean {
    try {
        const payload = JSON.parse(decodeBase64Url(token.split(".")[1] ?? "")) as { exp?: unknown };
        if (typeof payload.exp !== "number") return true;
        return payload.exp * 1000 <= Date.now() + 10_000;
    } catch {
        return true;
    }
}

function bearerToken(config: InternalAxiosRequestConfig): string | null {
    const header = config.headers.get("Authorization");
    return typeof header === "string" && header.startsWith("Bearer ") ? header.slice(7) : null;
}

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

// The backend has no authentication entry point, so an expired access token is answered with 403,
// not 401. Refresh on 401, and on 403 only when the token we sent is expired: a 403 with a valid
// token is a real permission error (e.g. a non-admin on /api/admin/**) and must not refresh.
function shouldRefresh(status: number | undefined, config: RetriableConfig): boolean {
    if (status === 401) return true;
    if (status === 403) {
        const token = bearerToken(config);
        return token !== null && isJwtExpired(token);
    }
    return false;
}

// Access token for requests sent outside axios (native file uploads, see services/imageService.ts):
// refreshed first when it is expired, or when `force` is set (after the server rejected it).
// Returns null when there is no session.
export async function getFreshAccessToken(force = false): Promise<string | null> {
    const token = await getAccessToken();
    if (!force && token && !isJwtExpired(token)) return token;
    try {
        return await refreshAccessToken();
    } catch {
        //session over (AuthContext already notified) or offline: let the request fail on its own
        return force ? null : token;
    }
}

// Same rule as the response interceptor, for callers that only know the status and the token they sent.
export function shouldRefreshFor(status: number, token: string | null): boolean {
    return status === 401 || (status === 403 && token !== null && isJwtExpired(token));
}

// ---- interceptors ----
api.interceptors.request.use(async (config) => {
    // FormData must go out without a Content-Type of ours: React Native writes
    // "multipart/form-data; boundary=..." itself. Unsetting it (false) also matters because the
    // instance default is application/json, which would make axios serialize the FormData to JSON.
    if (config.data instanceof FormData) config.headers.setContentType(false);
    if (isPublicPath(config.url)) {
        config.headers.delete("Authorization");
        return config;
    }
    const token = await getAccessToken();
    if (token) config.headers.set("Authorization", `Bearer ${token}`);
    return config;
});

api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
        const original = error.config as RetriableConfig | undefined;
        if (
            !original ||
            original._retry ||
            isPublicPath(original.url) ||
            !shouldRefresh(error.response?.status, original)
        ) {
            throw error;
        }

        original._retry = true;
        let newToken: string;
        try {
            newToken = await refreshAccessToken();
        } catch {
            // Session expired (AuthContext already notified) or network failure:
            // surface the original error to the caller.
            throw error;
        }
        original.headers.set("Authorization", `Bearer ${newToken}`);
        return api(original);
    },
);

export default api;
