import Constants from "expo-constants";

export const APP_NAME = "Gatherly";

// Backend port used when the origin is derived from the dev server (see devServerOrigin).
const DEFAULT_API_PORT = "9698";

// In development (expo start / dev client) Expo serves `hostUri`, e.g. "192.168.0.10:8081": the address this
// device already uses to reach the computer running Metro. The backend runs on that same computer, so we reuse
// its host with the backend port. Release builds have no hostUri, so they must set EXPO_PUBLIC_API_URL.
function devServerOrigin(): string | null {
    const hostUri = Constants.expoConfig?.hostUri?.trim();
    if (!hostUri) return null;
    const authority = hostUri.replace(/^[a-z]+:\/\//i, "").split("/")[0];
    const host = authority.startsWith("[") ? authority.slice(0, authority.indexOf("]") + 1) : authority.split(":")[0];
    if (!host) return null;
    const port = process.env.EXPO_PUBLIC_API_PORT?.trim() || DEFAULT_API_PORT;
    return `http://${host}:${port}`;
}

// EXPO_PUBLIC_API_URL is the backend origin, e.g. http://192.168.0.10:9698 or https://api.example.com
// (set it in .env, see .env.example). A trailing "/api" is accepted too, so both forms work.
// Without it the origin comes from the dev server address; there is no hardcoded host.
function resolveApiUrl(raw: string | undefined): string {
    const base = (raw?.trim() || devServerOrigin() || "").replace(/\/+$/, "");
    if (!base) {
        console.warn("[config] EXPO_PUBLIC_API_URL is not set and no dev server host is known; API calls will fail.");
        return "/api";
    }
    return base.endsWith("/api") ? base : `${base}/api`;
}

export const API_URL = resolveApiUrl(process.env.EXPO_PUBLIC_API_URL);

// Backend origin (API_URL without the trailing "/api"), e.g. http://192.168.0.10:9698.
// Uploaded files are served from <origin>/image/**, outside /api.
export const API_ORIGIN = API_URL.replace(/\/api$/, "");

// Google OAuth *Web* client ID (public, not a secret). The backend verifies ID tokens against this same value
// (GOOGLE_CLIENT_ID / google.client-id on the server), so both must stay in sync.
// The Android OAuth client (package + SHA-1) must live in the same Google Cloud project.
// Set EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in .env (development) or the EAS environment (preview/production);
// app.config.ts stops preview/production builds when it is missing.
function resolveGoogleWebClientId(raw: string | undefined): string {
    const value = raw?.trim() ?? "";
    if (!value) {
        console.warn("[config] EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is not set; Google sign-in will fail.");
    }
    return value;
}

export const GOOGLE_WEB_CLIENT_ID = resolveGoogleWebClientId(process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID);
