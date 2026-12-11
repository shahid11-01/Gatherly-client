import { useCallback, useEffect, useRef, useState } from "react";

import { getStatus, logError } from "../api/errors";
import * as imageService from "../services/imageService";
import { UploadSource } from "../utils/upload";
import { perfLog, perfNow } from "../utils/perf";

export type StagingStatus = "queued" | "uploading" | "done" | "failed";

export interface StagedImage {
    key: string;
    source: UploadSource;
    status: StagingStatus;
    //0..1 while uploading
    progress: number;
    //staging token once uploaded
    token?: string;
    error?: unknown;
}

// Two photos at a time: enough to keep the connection busy, without one slow photo starving the rest.
const CONCURRENCY = 2;

// Network errors (no answer, timeout) are retried once right away; a 4xx answer (wrong format, too large) is not.
async function stageWithRetry(source: UploadSource, onProgress: (p: number) => void): Promise<string> {
    try {
        return await imageService.stageImage(source, onProgress);
    } catch (error) {
        const status = getStatus(error);
        if (status !== undefined && status < 500) throw error;
        onProgress(0);
        return imageService.stageImage(source, onProgress);
    }
}

// Uploads picked photos in the background as soon as they are chosen, so they are usually on the server by the
// time the user taps "Create". The event itself is only created afterwards, with the tokens (all or nothing).
export function useImageStaging() {
    const [items, setItems] = useState<StagedImage[]>([]);
    const itemsRef = useRef<StagedImage[]>([]);
    const active = useRef(0);
    const generation = useRef(0);
    const waiters = useRef<(() => void)[]>([]);
    const mounted = useRef(true);

    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);

    const commit = useCallback((next: StagedImage[]) => {
        itemsRef.current = next;
        if (mounted.current) setItems(next);
        //wake up settle() callers so they can check again
        const pending = waiters.current;
        waiters.current = [];
        pending.forEach((wake) => wake());
    }, []);

    const patch = useCallback((key: string, change: Partial<StagedImage>) => {
        if (!itemsRef.current.some((i) => i.key === key)) return; //removed by a newer selection
        commit(itemsRef.current.map((i) => (i.key === key ? { ...i, ...change } : i)));
    }, [commit]);

    const pump = useCallback(() => {
        while (active.current < CONCURRENCY) {
            const next = itemsRef.current.find((i) => i.status === "queued");
            if (!next) return;
            active.current += 1;
            patch(next.key, { status: "uploading", progress: 0, error: undefined });
            const started = perfNow();
            let lastProgress = 0;
            stageWithRetry(next.source, (progress) => {
                //progress events can be frequent: only re-render on visible steps
                if (progress - lastProgress >= 0.05 || progress >= 1) {
                    lastProgress = progress;
                    patch(next.key, { progress });
                }
            })
                .then((token) => {
                    perfLog("stage image", started, `size=${next.source.fileSize ?? "?"}`);
                    patch(next.key, { status: "done", progress: 1, token });
                })
                .catch((error: unknown) => {
                    logError("stageImage", error);
                    patch(next.key, { status: "failed", error });
                })
                .finally(() => {
                    active.current -= 1;
                    pump();
                });
        }
    }, [patch]);

    // Replace the selection and start uploading it. Uploads of photos no longer selected finish quietly
    // (the server deletes unused staged photos after 24 h).
    const replace = useCallback((sources: UploadSource[]) => {
        generation.current += 1;
        const gen = generation.current;
        commit(sources.map((source, index) => ({ key: `${gen}-${index}`, source, status: "queued", progress: 0 })));
        pump();
    }, [commit, pump]);

    const clear = useCallback(() => replace([]), [replace]);

    // Queue failed photos again; with `all`, also the uploaded ones (their tokens expired on the server).
    const retry = useCallback((all = false) => {
        commit(itemsRef.current.map((i) =>
            i.status === "failed" || (all && i.status === "done")
                ? { ...i, status: "queued", progress: 0, token: undefined, error: undefined }
                : i));
        pump();
    }, [commit, pump]);

    // Resolves with the final list once nothing is queued or uploading.
    const settle = useCallback((): Promise<StagedImage[]> => new Promise((resolve) => {
        const check = () => {
            const busy = itemsRef.current.some((i) => i.status === "queued" || i.status === "uploading");
            if (busy) waiters.current.push(check);
            else resolve(itemsRef.current);
        };
        check();
    }), []);

    const done = items.filter((i) => i.status === "done").length;
    const failed = items.filter((i) => i.status === "failed").length;

    return { items, done, failed, total: items.length, replace, clear, retry, settle };
}
