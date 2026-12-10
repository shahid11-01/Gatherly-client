import { useCallback, useEffect, useRef, useState } from "react";

import { logError } from "@/src/api/errors";
import { PageResponse } from "@/src/types/admin";

type Mode = "initial" | "refresh" | "more" | "silent";

// Infinite-scroll list over a PageResponse endpoint.
// - `fetchPage` must be memoized; when it changes (new search / filter) the list restarts at page 0
// - answers to an older request are ignored, so fast filter changes never show stale rows
// - `silentReload` refetches every loaded page without spinners (used after an edit or delete)
export function usePagedList<T>(
    fetchPage: (page: number) => Promise<PageResponse<T>>,
    keyOf: (item: T) => string | number,
) {
    const [items, setItems] = useState<T[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(0);
    const [last, setLast] = useState(true);
    const [initialLoading, setInitialLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    //raw error; translated by the screen
    const [error, setError] = useState<unknown>(null);

    const requestId = useRef(0);
    const keyRef = useRef(keyOf);
    keyRef.current = keyOf;
    const state = useRef({ page: 0, last: true, busy: false });

    const load = useCallback(async (mode: Mode) => {
        if (mode === "more" && (state.current.last || state.current.busy)) return;
        const id = ++requestId.current;
        state.current.busy = true;
        if (mode === "initial") setInitialLoading(true);
        if (mode === "refresh") setRefreshing(true);
        if (mode === "more") setLoadingMore(true);

        try {
            if (mode === "more") {
                const next = state.current.page + 1;
                const res = await fetchPage(next);
                if (id !== requestId.current) return;
                setItems((prev) => {
                    const seen = new Set(prev.map((item) => keyRef.current(item)));
                    return [...prev, ...(res.content ?? []).filter((item) => !seen.has(keyRef.current(item)))];
                });
                state.current = { page: next, last: res.last, busy: false };
                setPage(next);
                setLast(res.last);
                setTotal(res.total);
            } else {
                //reload everything that was visible (at least page 0) so the scroll position stays meaningful
                const pages = mode === "silent" ? state.current.page : 0;
                const results: PageResponse<T>[] = [];
                for (let p = 0; p <= pages; p++) {
                    const res = await fetchPage(p);
                    results.push(res);
                    if (res.last) break;
                }
                if (id !== requestId.current) return;
                const seen = new Set<string | number>();
                const merged: T[] = [];
                results.forEach((res) => (res.content ?? []).forEach((item) => {
                    const key = keyRef.current(item);
                    if (!seen.has(key)) {
                        seen.add(key);
                        merged.push(item);
                    }
                }));
                const lastRes = results[results.length - 1];
                state.current = { page: results.length - 1, last: lastRes.last, busy: false };
                setItems(merged);
                setPage(results.length - 1);
                setLast(lastRes.last);
                setTotal(lastRes.total);
            }
            setError(null);
        } catch (e) {
            if (id !== requestId.current) return;
            logError("pagedList", e);
            setError(e);
        } finally {
            if (id === requestId.current) {
                state.current.busy = false;
                setInitialLoading(false);
                setRefreshing(false);
                setLoadingMore(false);
            }
        }
    }, [fetchPage]);

    useEffect(() => {
        state.current = { page: 0, last: true, busy: false };
        load("initial");
    }, [load]);

    return {
        items,
        total,
        page,
        last,
        initialLoading,
        refreshing,
        loadingMore,
        error,
        reload: useCallback(() => load("initial"), [load]),
        refresh: useCallback(() => load("refresh"), [load]),
        loadMore: useCallback(() => load("more"), [load]),
        silentReload: useCallback(() => load("silent"), [load]),
    };
}
