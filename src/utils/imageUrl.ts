import { API_ORIGIN } from "../constants/app";
import type { EventResponse } from "../types/event";

// Backend origin (API_URL without the trailing "/api"). Uploaded files are served from <origin>/image/**.
export const SERVER_ORIGIN = API_ORIGIN;

// Hosts that only mean "this machine" (or the Android emulator's alias for the computer). A URL on one of them
// that differs from the API origin cannot be loaded from this device, so it is rewritten to the API origin.
const LOCAL_HOSTS = new Set(["10.0.2.2", "localhost", "127.0.0.1", "0.0.0.0", "::1", "[::1]"]);

function isLocalHost(host: string): boolean {
    const h = host.toLowerCase();
    return LOCAL_HOSTS.has(h) || h.startsWith("127.");
}

// "http://user@Host:9698" -> "host"; "[::1]:9698" -> "[::1]"
function hostOf(authority: string): string {
    const noUser = authority.slice(authority.lastIndexOf("@") + 1);
    if (noUser.startsWith("[")) return noUser.slice(0, noUser.indexOf("]") + 1);
    return noUser.split(":")[0];
}

const IMAGE_PATH = "/image/";

function decodeSegment(segment: string): string {
    try {
        return decodeURIComponent(segment);
    } catch {
        return segment; //a lone "%" etc.: treat as plain text
    }
}

// "/image//12/event/my photo.png" -> "/image/12/event/my%20photo.png"
// - duplicate slashes are collapsed (Spring Security rejects "//" in a URL with 403)
// - every segment is percent-encoded exactly once (already-encoded input is decoded first), so file
//   names with spaces, Korean or other special characters reach the server intact
//   (the backend decodes the path before looking up the file)
export function encodeImagePath(path: string): string {
    const [pathname, ...rest] = path.split("?");
    const query = rest.length ? `?${rest.join("?")}` : "";
    const segments = pathname.split("/").filter((segment) => segment.length > 0);
    return `/${segments.map((segment) => encodeURIComponent(decodeSegment(segment))).join("/")}${query}`;
}

// Turns whatever the backend returned for an image into a URL this device can load.
// - "/image/..." (relative path)                      -> API origin + path
// - absolute URL on 10.0.2.2 / localhost / 127.0.0.1  -> API origin + path, when that origin is not the API origin
//   (e.g. a server still configured for the emulator, seen from a real phone)
// - absolute URL on any other host                    -> kept (production domain, CDN, Google avatar, ...)
// - a server file path such as "C:\dir/image/..."      -> API origin + "/image/..."
// - file://, content://, data:, blob:, ... (local)    -> unchanged
// "/image/..." paths are percent-encoded once and duplicate slashes collapsed.
export function resolveImageUrl(urlOrPath: string | null | undefined): string | null {
    const value = urlOrPath?.trim();
    if (!value) return null;
    if (/^(file|content|data|blob|asset|ph):/i.test(value)) return value;

    const absolute = /^(https?):\/\/([^/?#]+)(.*)$/i.exec(value);
    if (absolute) {
        const [, scheme, authority, rest] = absolute;
        const origin = `${scheme.toLowerCase()}://${authority}`;
        const replace = SERVER_ORIGIN !== "" && isLocalHost(hostOf(authority)) && origin.toLowerCase() !== SERVER_ORIGIN.toLowerCase();
        const base = replace ? SERVER_ORIGIN : origin;
        const path = rest.replace(/\/{2,}/g, "/");
        if (path.startsWith(IMAGE_PATH)) return `${base}${encodeImagePath(path)}`;
        return replace ? `${base}${path}` : value;
    }

    const normalized = value.replace(/\\/g, "/").replace(/\/{2,}/g, "/");
    if (normalized.startsWith("/")) return `${SERVER_ORIGIN}${encodeImagePath(normalized)}`;
    const index = normalized.indexOf(IMAGE_PATH);
    return index >= 0 ? `${SERVER_ORIGIN}${encodeImagePath(normalized.slice(index))}` : null;
}

// One event photo, with every size resolved to a non-empty raw URL (pass it to RemoteImage / resolveImageUrl).
export interface EventPhoto {
    //stable React key: the image id when the backend sends one
    key: string;
    //detail size (max 1600 px) -> original
    display: string;
    //list size (max 400 px) -> detail size -> original
    thumbnail: string;
    original: string;
}

type PhotoSource = Pick<EventResponse, "images" | "imageUrls" | "imageUrl">;

//first value that is a non-blank string ("" from the server counts as missing)
function firstUrl(...values: (string | null | undefined)[]): string | undefined {
    for (const value of values) {
        if (typeof value === "string" && value.trim().length > 0) return value;
    }
    return undefined;
}

// Every photo of an event, in the server's order. Reads `images` (id + display/thumbnail sizes) when present,
// otherwise `imageUrls`, otherwise the old single `imageUrl` field, so older responses keep working.
export function eventPhotos(event: Partial<PhotoSource> | null | undefined): EventPhoto[] {
    if (!event) return [];
    const images = Array.isArray(event.images) ? event.images : [];
    const urls = Array.isArray(event.imageUrls) ? event.imageUrls : [];

    if (images.length > 0) {
        const photos: EventPhoto[] = [];
        images.forEach((img, index) => {
            const original = firstUrl(img?.url, img?.displayUrl, img?.thumbnailUrl, urls[index]);
            if (!original) return;
            const display = firstUrl(img.displayUrl, original) as string;
            photos.push({
                key: img.id != null ? `img-${img.id}` : `idx-${index}-${original}`,
                display,
                thumbnail: firstUrl(img.thumbnailUrl, display) as string,
                original,
            });
        });
        if (photos.length > 0) return photos;
    }

    const list = urls.length > 0 ? urls : [event.imageUrl];
    return list
        .map((url, index) => ({ url: firstUrl(url), index }))
        .filter((p): p is { url: string; index: number } => !!p.url)
        .map(({ url, index }) => ({ key: `url-${index}-${url}`, display: url, thumbnail: url, original: url }));
}

// First photo of an event in list size (max 400 px). Falls back to the detail size, then the original.
export function eventThumbnail(event: Partial<PhotoSource>): string | undefined {
    return eventPhotos(event)[0]?.thumbnail;
}

// First photo of an event in detail size (max 1600 px, EXIF orientation applied), same fallbacks.
export function eventDisplayImage(event: Partial<PhotoSource>): string | undefined {
    return eventPhotos(event)[0]?.display;
}
