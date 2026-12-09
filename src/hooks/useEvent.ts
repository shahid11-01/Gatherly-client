import { useCallback, useEffect, useState } from "react";

import { getErrorMessage, logError } from "@/src/api/errors";
import * as eventService from "@/src/services/eventService";
import { EventResponse } from "@/src/types/event";

//loads one event with loading / error state
export function useEvent(eventId: number) {
    const [event, setEvent] = useState<EventResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            setEvent(await eventService.getEvent(eventId));
        } catch (e) {
            logError("getEvent", e);
            setError(getErrorMessage(e, "Could not load this event."));
        } finally {
            setLoading(false);
        }
    }, [eventId]);

    useEffect(() => { load(); }, [load]);

    return { event, loading, error, reload: load };
}
