export const APP_NAME = "Gatherly";

// Android emulator alias for the host machine's localhost; Spring Boot listens on 9698.
const DEFAULT_SERVER_URL = "http://10.0.2.2:9698";

// EXPO_PUBLIC_API_URL is the backend origin, e.g. http://192.168.0.10:9698 (set it in .env, see .env.example).
// A trailing "/api" is accepted too, so both forms work.
function resolveApiUrl(raw: string | undefined): string {
    const base = (raw?.trim() || DEFAULT_SERVER_URL).replace(/\/+$/, "");
    return base.endsWith("/api") ? base : `${base}/api`;
}

export const API_URL = resolveApiUrl(process.env.EXPO_PUBLIC_API_URL);

// Google OAuth *Web* client ID (public, not a secret). The backend verifies ID tokens against this same value
// (google.client-id in the server's application.properties), so both must stay in sync.
// The Android OAuth client (package + SHA-1) must live in the same Google Cloud project.
const DEFAULT_GOOGLE_WEB_CLIENT_ID = "237759734403-s1jjqmlk7cc98iaa6v4hu9p9sp8qo37e.apps.googleusercontent.com";

export const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || DEFAULT_GOOGLE_WEB_CLIENT_ID;
