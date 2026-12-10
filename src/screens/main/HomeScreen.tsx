import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useCallback, useEffect, useRef, useState } from "react";
import {
    ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getErrorMessage, logError } from "@/src/api/errors";
import { useDataChanged } from "@/src/utils/dataEvents";
import EventCard from "@/src/components/common/EventCard";
import ErrorState from "@/src/components/ui/ErrorState";
import { EVENT_CATEGORIES } from "@/src/constants/categories";
import { useAuth } from "@/src/context/AuthContext";
import { useLanguage } from "@/src/context/LangaugeContext";
import { fmt, Translation } from "@/src/localization";
import * as eventService from "@/src/services/eventService";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";
import { EventCategory, EventResponse } from "@/src/types/event";
import { AppStackParamList } from "@/src/types/navigation";

//"All" (null) + the first seven categories
const CATEGORIES: (EventCategory | null)[] = [null, ...EVENT_CATEGORIES.slice(0, 7)];

function greeting(t: Translation): string {
    const hour = new Date().getHours();
    if (hour < 12) return t.home.goodMorning;
    if (hour < 18) return t.home.goodAfternoon;
    return t.home.goodEvening;
}

export default function HomeScreen() {
    const { user } = useAuth();
    const { t } = useLanguage();
    const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();

    const [featured, setFeatured] = useState<EventResponse[]>([]);
    const [nearby, setNearby] = useState<EventResponse[]>([]);
    const [selected, setSelected] = useState<EventCategory | null>(null);
    const [loading, setLoading] = useState(true);
    //raw errors; messages are translated at render time
    const [error, setError] = useState<unknown>(null);

    // search
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<EventResponse[]>([]);
    const [searching, setSearching] = useState(false);
    const [searchError, setSearchError] = useState<unknown>(null);

    const loadFeatured = useCallback(async () => {
        try {
            const res = await eventService.getFeatured(0);
            setFeatured(res.events);
        } catch (e) {
            //featured is optional: the section simply stays empty
            logError("featured", e);
        }
    }, []);

    //"All" (null) = every event, newest first; a category filters the same list.
    //(It used to call /event/nearby, which only returns events that have not started yet, so events
    //created today but already started never showed up under "All".)
    //Only the latest request may update the list: a slow "All" response must not overwrite a
    //category that was picked after it (and the other way round).
    const requestId = useRef(0);
    const loadNearby = useCallback(async (cat: EventCategory | null) => {
        const id = ++requestId.current;
        try {
            setLoading(true);
            setError(null);
            const res = await eventService.getEvents(0, cat ?? undefined);
            if (id === requestId.current) setNearby(res.events);
        } catch (e) {
            logError("events", e);
            if (id === requestId.current) setError(e);
        } finally {
            if (id === requestId.current) setLoading(false);
        }
    }, []);

    useEffect(() => { loadFeatured(); }, [loadFeatured]);
    useEffect(() => { loadNearby(selected); }, [selected, loadNearby]);
    //a deleted or edited event must not stay on the home lists
    useDataChanged(["events"], () => {
        loadFeatured();
        loadNearby(selected);
    });

    // debounced search: runs 400ms after the user stops typing
    useEffect(() => {
        if (!query.trim()) { setResults([]); return; }
        const timer = setTimeout(async () => {
            try {
                setSearching(true);
                setSearchError(null);
                const res = await eventService.searchEvents(query.trim(), 0);
                setResults(res.events);
            } catch (e) {
                logError("search", e);
                setResults([]);
                setSearchError(e);
            } finally {
                setSearching(false);
            }
        }, 400);
        return () => clearTimeout(timer);
    }, [query]);

    const openEvent = (eventId: number) => navigation.navigate("EventDetail", { eventId });

    const isSearching = query.trim().length > 0;

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing.lg }}>
                <Text style={styles.greeting}>{greeting(t)}</Text>
                <Text style={styles.name}>{user?.userName ?? t.home.fallbackName}</Text>

                {/* Search */}
                <View style={styles.search}>
                    <Ionicons name="search" size={18} color={Colors.light.muted} />
                    <TextInput
                        placeholder={t.home.searchPlaceholder}
                        style={{ flex: 1 }}
                        value={query}
                        onChangeText={setQuery}
                        returnKeyType="search"
                    />
                    {isSearching && (
                        <TouchableOpacity onPress={() => setQuery("")}>
                            <Ionicons name="close-circle" size={18} color={Colors.light.muted} />
                        </TouchableOpacity>
                    )}
                </View>

                {isSearching ? (
                    /* ---- Search results ---- */
                    <>
                        <Text style={styles.section}>{t.home.searchResults}</Text>
                        {searching ? (
                            <ActivityIndicator color={Colors.light.primary} style={{ marginTop: 20 }} />
                        ) : searchError ? (
                            <ErrorState compact message={getErrorMessage(searchError, t, t.home.searchFailed)} />
                        ) : results.length === 0 ? (
                            <Text style={styles.empty}>{fmt(t.home.noResults, { query })}</Text>
                        ) : (
                            results.map((ev) => (
                                <EventCard key={ev.eventId} event={ev} onPress={() => openEvent(ev.eventId)} />
                            ))
                        )}
                    </>
                ) : (
                    /* ---- Normal home ---- */
                    <>
                        <Text style={styles.section}>{t.home.categories}</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.md }}>
                            {CATEGORIES.map((c) => {
                                const active = selected === c;
                                return (
                                    <TouchableOpacity
                                        key={c ?? "ALL"}
                                        style={[styles.chip, active && styles.chipActive]}
                                        onPress={() => setSelected(c)}
                                    >
                                        <Text style={active ? styles.chipTextActive : styles.chipText}>
                                            {c ? t.categories[c] : t.home.all}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>

                        <Text style={styles.section}>{t.home.featuredEvents}</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.md }}>
                            {featured.map((ev) => (
                                <EventCard key={ev.eventId} event={ev} variant="featured" onPress={() => openEvent(ev.eventId)} />
                            ))}
                        </ScrollView>

                        <Text style={styles.section}>{selected ? t.categories[selected] : t.home.recentEvents}</Text>
                        {loading ? (
                            <ActivityIndicator color={Colors.light.primary} style={{ marginTop: 20 }} />
                        ) : error ? (
                            <ErrorState compact message={getErrorMessage(error, t, t.home.loadFailed)} onRetry={() => loadNearby(selected)} />
                        ) : nearby.length === 0 ? (
                            <Text style={styles.empty}>{t.home.noEvents}</Text>
                        ) : (
                            nearby.map((ev) => (
                                <EventCard key={ev.eventId} event={ev} onPress={() => openEvent(ev.eventId)} />
                            ))
                        )}
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background },
    greeting: { color: Colors.light.textSecondary, fontSize: 14 },
    name: { fontSize: 24, fontWeight: "800", marginBottom: Spacing.md },
    search: {
        flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: Colors.light.surfaceMuted,
        borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, marginBottom: Spacing.lg,
    },
    section: { fontSize: 18, fontWeight: "700", marginBottom: 10, marginTop: 6 },
    chip: {
        paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginRight: 8,
        borderWidth: 1, borderColor: Colors.light.border, backgroundColor: Colors.light.white,
    },
    chipActive: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
    chipText: { color: Colors.light.textBody },
    chipTextActive: { color: Colors.light.white, fontWeight: "600" },
    empty: { color: Colors.light.muted, textAlign: "center", marginTop: 20 },
});