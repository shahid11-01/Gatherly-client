import { getInfoAsync } from "expo-file-system/legacy";
import { ImagePickerOptions } from "expo-image-picker";

// A picked image: expo-image-picker's ImagePickerAsset fits this shape (uri, mimeType, fileName, fileSize).
export interface UploadSource {
    uri: string;
    mimeType?: string | null;
    fileName?: string | null;
    fileSize?: number | null;
}

// Same limit as the backend (spring.servlet.multipart.max-file-size): a bigger file is refused before
// it is sent instead of after a long upload.
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

// Photos per event (create and edit screens).
export const MAX_EVENT_IMAGES = 5;

// Picker settings shared by every image upload. quality < 1 makes the Android picker decode and re-encode
// each JPEG at 70 % (a 4.3 MB 12 MP photo becomes ~1.4 MB), which is what keeps uploads short.
// It does NOT resize (the picker has no size option), and the re-encode costs ~1.6 s per 12 MP photo on the
// emulator before the picker returns. A max-1600 px resize needs expo-image-manipulator, a native module that is
// not in this build; the server stores a 1600 px version and a thumbnail instead (see the backend ImageProcessingService).
// PNGs are kept as PNG by the picker (quality does not apply to them).
export const IMAGE_PICKER_OPTIONS: ImagePickerOptions = {
    mediaTypes: ["images"],
    quality: 0.7,
    exif: false,
};

// expo-image-picker asset -> UploadSource
export function toUploadSource(asset: UploadSource): UploadSource {
    return { uri: asset.uri, mimeType: asset.mimeType, fileName: asset.fileName, fileSize: asset.fileSize };
}

// Size of the file that will actually be sent. The Android picker reports the *original* photo's size as
// fileSize even after re-encoding it (4.3 MB reported for a 1.4 MB file), so the real file is checked.
async function actualSize(source: UploadSource): Promise<number | undefined> {
    try {
        const info = await getInfoAsync(source.uri);
        if (info.exists && typeof info.size === "number") return info.size;
    } catch {
        //unknown uri scheme: fall back to what the picker said
    }
    return typeof source.fileSize === "number" ? source.fileSize : undefined;
}

// Picked images that fit the upload limit (with their real size), and how many were dropped.
// Unknown sizes are left to the server.
export async function withinUploadLimit(sources: UploadSource[]): Promise<{ fitting: UploadSource[]; dropped: number }> {
    const sized = await Promise.all(sources.map(async (s) => ({ ...s, fileSize: (await actualSize(s)) ?? s.fileSize })));
    const fitting = sized.filter((s) => !(typeof s.fileSize === "number" && s.fileSize > MAX_UPLOAD_BYTES));
    return { fitting, dropped: sized.length - fitting.length };
}

const EXT_TO_MIME: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    gif: "image/gif",
    heic: "image/heic",
    heif: "image/heif",
};

const MIME_TO_EXT: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/heic": "heic",
    "image/heif": "heif",
};

function extensionOf(name: string): string | undefined {
    const dot = name.lastIndexOf(".");
    return dot > 0 ? name.slice(dot + 1).toLowerCase() : undefined;
}

// File name and image Content-Type for an upload part: the picker's mimeType when present, otherwise derived
// from the file extension, otherwise image/jpeg. (The backend decides the real format from the file content.)
export function uploadMeta(source: UploadSource | string, fallbackName: string): { uri: string; name: string; type: string } {
    const { uri, mimeType, fileName } = typeof source === "string" ? { uri: source } as UploadSource : source;

    const uriName = uri.split("?")[0].split("/").pop() || "";
    let name = fileName?.trim() || uriName || fallbackName;

    const fromExt = EXT_TO_MIME[extensionOf(name) ?? ""];
    const type = mimeType && mimeType.startsWith("image/") ? mimeType : fromExt ?? "image/jpeg";

    // content:// uris often have no extension; give the file one that matches its type
    if (!extensionOf(name)) name = `${name}.${MIME_TO_EXT[type] ?? "jpg"}`;

    return { uri, name, type };
}

// React Native's FormData accepts { uri, name, type } file descriptors, which the DOM typings don't model.
export function toUploadFile(source: UploadSource | string, fallbackName: string): Blob {
    return uploadMeta(source, fallbackName) as unknown as Blob;
}
