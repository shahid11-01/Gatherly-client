import { isAxiosError } from "axios";
import { createUploadTask, FileSystemUploadType } from "expo-file-system/legacy";

import api, { getFreshAccessToken, shouldRefreshFor, UPLOAD_TIMEOUT_MS } from "../api/axios";
import { parseErrorCode, UploadError } from "../api/errors";
import { API_URL } from "../constants/app";
import { EventImageResponse, StagedImageResponse } from "../types/event";
import { toUploadFile, uploadMeta, UploadSource } from "../utils/upload";

const STAGE_PATH = "/event/staged-images";

// Why photos do not go through axios/fetch: React Native's Android networking wraps every request body in
// ProgressRequestBody, which reports progress once per *byte*. On the emulator that made a 7 MB upload run at
// ~30-60 KB/s (5 phone photos did not finish within 120 s). expo-file-system's native upload (OkHttp, counted per
// 8 KB chunk) is already in the app binary and sends the same multipart body at full network speed.

// Uploads one photo to the staging area and returns its token (sent with createEvent as imageTokens).
// onProgress gets 0..1. Throws UploadError (status + backend error code) on failure.
export async function stageImage(image: UploadSource, onProgress?: (fraction: number) => void): Promise<string> {
    const body = await uploadOne<StagedImageResponse[]>(STAGE_PATH, image, onProgress);
    if (!body?.[0]?.token) throw new UploadError(undefined, undefined, "malformed staging response");
    return body[0].token;
}

// Adds one photo to an existing event (POST /event/{eventId}/images, host only) and returns the saved image(s).
export async function addEventImage(
    eventId: number,
    image: UploadSource,
    onProgress?: (fraction: number) => void,
): Promise<EventImageResponse[]> {
    return uploadOne<EventImageResponse[]>(`/event/${eventId}/images`, image, onProgress);
}

// One multipart "images" upload to `path` (relative to API_URL); returns the parsed JSON answer.
async function uploadOne<T>(path: string, image: UploadSource, onProgress?: (fraction: number) => void): Promise<T> {
    if (!image.uri.startsWith("file://")) {
        //content:// and other uris cannot be read by the native uploader: use the (slower) axios path
        return uploadWithAxios<T>(path, image, onProgress);
    }
    const token = await getFreshAccessToken();
    let result = await nativeUpload(path, image, token, onProgress);
    if (shouldRefreshFor(result.status, token)) {
        //access token expired during the upload: refresh once and send again
        const fresh = await getFreshAccessToken(true);
        if (fresh) result = await nativeUpload(path, image, fresh, onProgress);
    }
    if (result.status < 200 || result.status >= 300) {
        throw new UploadError(result.status, parseErrorCode(result.body));
    }
    try {
        return JSON.parse(result.body) as T;
    } catch {
        throw new UploadError(result.status, undefined, "malformed upload response");
    }
}

async function nativeUpload(
    path: string,
    image: UploadSource,
    accessToken: string | null,
    onProgress?: (fraction: number) => void,
): Promise<{ status: number; body: string }> {
    const { type } = uploadMeta(image, "image.jpg");
    const task = createUploadTask(
        `${API_URL}${path}`,
        image.uri,
        {
            httpMethod: "POST",
            uploadType: FileSystemUploadType.MULTIPART,
            fieldName: "images",
            mimeType: type,
            headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
        },
        (p) => {
            if (p.totalBytesExpectedToSend > 0) onProgress?.(p.totalBytesSent / p.totalBytesExpectedToSend);
        },
    );
    //the native client only has inactivity timeouts (60 s): also cap the whole upload
    let timedOut = false;
    const timer = setTimeout(() => {
        timedOut = true;
        task.cancelAsync().catch(() => undefined);
    }, UPLOAD_TIMEOUT_MS);
    try {
        const result = await task.uploadAsync();
        if (!result || timedOut) throw new UploadError(undefined, undefined, "upload timed out");
        return { status: result.status, body: result.body };
    } catch (error) {
        if (error instanceof UploadError) throw error;
        //native network failure (no answer from the server)
        throw new UploadError(undefined, undefined, error instanceof Error ? error.message : "network error");
    } finally {
        clearTimeout(timer);
    }
}

async function uploadWithAxios<T>(path: string, image: UploadSource, onProgress?: (fraction: number) => void): Promise<T> {
    const formData = new FormData();
    formData.append("images", toUploadFile(image, "image.jpg"));
    try {
        //no Content-Type here: React Native adds "multipart/form-data; boundary=..." (see api/axios.ts)
        const response = await api.post<T>(path, formData, {
            timeout: UPLOAD_TIMEOUT_MS,
            onUploadProgress: (e) => {
                if (e.total) onProgress?.(e.loaded / e.total);
            },
        });
        return response.data;
    } catch (error) {
        if (isAxiosError(error)) {
            const data = error.response?.data as { code?: unknown } | undefined;
            throw new UploadError(error.response?.status, typeof data?.code === "string" ? data.code : undefined);
        }
        throw error;
    }
}
