import { useCallback, useEffect, useState } from "react";

import { describeError, logError } from "@/src/api/errors";
import { useLanguage } from "@/src/context/LangaugeContext";
import * as eventService from "@/src/services/eventService";
import { useDataChanged } from "@/src/utils/dataEvents";
import { EventResponse } from "@/src/types/event";

//loads one event with loading / error state
export function useEvent(eventId: number) {
    const [event, setEvent] = useState<EventResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const { t } = useLanguage();
    //raw error; translated below so the message follows the current language
    const [rawError, setRawError] = useState<unknown>(null);

    const load = useCallback(async () => {
        try {
            setLoading(true);
            setRawError(null);
            setEvent(await eventService.getEvent(eventId));
        } catch (e) {
            logError("getEvent", e);
            setRawError(e);
        } finally {
            setLoading(false);
        }
    }, [eventId]);

    useEffect(() => { load(); }, [load]);
    //participants approved/removed or the event edited elsewhere: show the new counts and values
    useDataChanged(["events"], () => { load(); });

    //404 = the event was deleted (by its host or an admin): say so instead of a raw server message
    const error = rawError ? describeError(rawError, t, t.event.loadFailed, { 404: t.event.notFound }) : null;
    return { event, loading, error, reload: load };
}
