import { useEffect, useRef } from "react";

// Tiny change bus: after a create / update / delete, the screen emits the affected topics and every
// mounted list or detail that shows that data reloads, so a deleted item never stays on screen.
export type DataTopic = "users" | "events" | "inquiries" | "myInquiries";

const listeners = new Map<DataTopic, Set<() => void>>();

export function emitDataChanged(...topics: DataTopic[]): void {
    const called = new Set<() => void>();
    for (const topic of topics) {
        listeners.get(topic)?.forEach((listener) => {
            if (called.has(listener)) return;
            called.add(listener);
            try {
                listener();
            } catch {
                // a failing listener must not stop the others
            }
        });
    }
}

export function useDataChanged(topics: DataTopic[], onChange: () => void): void {
    const callback = useRef(onChange);
    callback.current = onChange;
    const key = topics.join(",");

    useEffect(() => {
        const listener = () => callback.current();
        const list = key.split(",") as DataTopic[];
        list.forEach((topic) => {
            if (!listeners.has(topic)) listeners.set(topic, new Set());
            listeners.get(topic)!.add(listener);
        });
        return () => list.forEach((topic) => listeners.get(topic)?.delete(listener));
    }, [key]);
}
