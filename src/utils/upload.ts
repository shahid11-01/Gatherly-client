// React Native's FormData accepts { uri, name, type } file descriptors, which the DOM typings don't model.
export function toUploadFile(uri: string, fallbackName: string): Blob {
    const name = uri.split("/").pop() || fallbackName;
    const ext = name.split(".").pop()?.toLowerCase();
    const type = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
    return { uri, name, type } as unknown as Blob;
}
