// A picked image: expo-image-picker's ImagePickerAsset fits this shape (uri, mimeType, fileName).
export interface UploadSource {
    uri: string;
    mimeType?: string | null;
    fileName?: string | null;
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

// React Native's FormData accepts { uri, name, type } file descriptors, which the DOM typings don't model.
// The backend rejects parts whose Content-Type is not image/*, so the type is always an image type:
// the picker's mimeType when present, otherwise derived from the file extension, otherwise image/jpeg.
export function toUploadFile(source: UploadSource | string, fallbackName: string): Blob {
    const { uri, mimeType, fileName } = typeof source === "string" ? { uri: source } as UploadSource : source;

    const uriName = uri.split("?")[0].split("/").pop() || "";
    let name = fileName?.trim() || uriName || fallbackName;

    const fromExt = EXT_TO_MIME[extensionOf(name) ?? ""];
    const type = mimeType && mimeType.startsWith("image/") ? mimeType : fromExt ?? "image/jpeg";

    // content:// uris often have no extension; give the file one that matches its type
    if (!extensionOf(name)) name = `${name}.${MIME_TO_EXT[type] ?? "jpg"}`;

    return { uri, name, type } as unknown as Blob;
}
