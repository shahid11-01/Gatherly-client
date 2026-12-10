import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useCallback, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { describeError, logError } from "@/src/api/errors";
import { emitDataChanged } from "@/src/utils/dataEvents";
import EventCard from "@/src/components/common/EventCard";
import ErrorState from "@/src/components/ui/ErrorState";
import Loading from "@/src/components/ui/Loading";
import { useLanguage } from "@/src/context/LangaugeContext";
import * as eventService from "@/src/services/eventService";
import * as participantService from "@/src/services/participantService";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";
import { EventResponse } from "@/src/types/event";
import { AppStackParamList } from "@/src/types/navigation";

type Tab = "HOSTED" | "JOINED" | "PENDING";

interface Lists {
    hosted: EventResponse[];
    joined: EventResponse[];
    pending: EventResponse[];
}

export default function MyEventsScreen() {
    const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
    const { t } = useLanguage();
    const [tab, setTab] = useState<Tab>("HOSTED");
    const [lists, setLists] = useState<Lists | null>(null);
    //raw error; translated at render time
    const [error, setError] = useState<unknown>(null);

    const load = useCallback(async () => {
        setError(null);
        //each list loads independently, so one failing endpoint doesn't hide the others
        const [hosted, joined, pending] = await Promise.allSettled([
            eventService.getHosted(0),
            eventService.getJoined(0),
            eventService.getPending(0),
        ]);
        const failed = [hosted, joined, pending].find((r) => r.status === "rejected");
        if (failed) {
            logError("myEvents", failed.reason);
            setError(failed.reason ?? new Error("load failed"));
        }
        if (failed && hosted.status === "rejected" && joined.status === "rejected" && pending.status === "rejected") {
            return;
        }
        setLists((prev) => ({
            hosted: hosted.status === "fulfilled" ? hosted.value.events : prev?.hosted ?? [],
            joined: joined.status === "fulfilled" ? joined.value.events : prev?.joined ?? [],
            pending: pending.status === "fulfilled" ? pending.value.events : prev?.pending ?? [],
        }));
    }, []);

    useFocusEffect(useCallback(() => { load(); }, [load]));

    const confirmAction = (title: string, message: string, confirmLabel: string, action: () => Promise<void>) => {
        Alert.alert(title, message, [
            { text: t.common.cancel, style: "cancel" },
            {
                text: confirmLabel,
                style: "destructive",
                onPress: async () => {
                    try {
                        await action();
                        await load();
                    } catch (e) {
                        logError(title, e);
                        alert(describeError(e, t, t.common.somethingWentWrong));
                        //the event may already be gone (404): reload so it disappears from the list
                        await load();
                    }
                },
            },
        ]);
    };

    const leave = (eventId: number) =>
        confirmAction(t.myEvents.leaveEvent, t.myEvents.leaveConfirm, t.myEvents.leaveEvent,
            () => participantService.leaveEvent(eventId));

    const cancel = (eventId: number) =>
        confirmAction(t.myEvents.cancelRequest, t.myEvents.cancelConfirm, t.myEvents.cancelRequest,
            () => participantService.cancelRequest(eventId));

    const handleDelete = (eventId: number) =>
        confirmAction(t.myEvents.deleteEvent, t.myEvents.deleteConfirm, t.myEvents.delete,
            async () => {
                await eventService.deleteEvent(eventId);
                emitDataChanged("events");
            });

    //hosted events open the host view; joined/pending open the public detail
    const openEvent = (eventId: number) =>
        tab === "HOSTED"
            ? navigation.navigate("HostedEventScreen", { eventId })
            : navigation.navigate("EventDetail", { eventId });

    const list = !lists ? [] : tab === "HOSTED" ? lists.hosted : tab === "JOINED" ? lists.joined : lists.pending;

    const TABS: { key: Tab; label: string; count?: number }[] = [
        { key: "HOSTED", label: t.myEvents.hosted },
        { key: "JOINED", label: t.myEvents.joined },
        { key: "PENDING", label: t.myEvents.pending, count: lists?.pending.length },
    ];

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <Text style={styles.header}>{t.myEvents.title}</Text>
            <View style={styles.tabs}>
                {TABS.map((item) => {
                    const active = tab === item.key;
                    return (
                        <TouchableOpacity key={item.key} style={styles.tab} onPress={() => setTab(item.key)}>
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                                <Text style={[styles.tabText, active && styles.tabActive]}>{item.label}</Text>
                                {item.count ? (
                                    <View style={styles.badge}><Text style={styles.badgeText}>{item.count}</Text></View>
                                ) : null}
                            </View>
                            {active && <View style={styles.underline} />}
                        </TouchableOpacity>
                    );
                })}
            </View>

            {!lists && error ? (
                <ErrorState message={describeError(error, t, t.myEvents.loadFailed)} onRetry={load} />
            ) : !lists ? (
                <Loading />
            ) : (
                <ScrollView contentContainerStyle={{ padding: Spacing.lg }}>
                    {error ? <ErrorState compact message={describeError(error, t, t.myEvents.loadFailed)} onRetry={load} /> : null}
                    {list.length === 0 ? (
                        <Text style={styles.empty}>{t.myEvents.noEvents}</Text>
                    ) : list.map((ev) => (
                        <View key={ev.eventId} style={{ marginBottom: 8 }}>
                            <EventCard event={ev} onPress={() => openEvent(ev.eventId)} />
                            {tab === "HOSTED" && (
                                <View style={styles.actions}>
                                    <TouchableOpacity style={[styles.btn, styles.editBtn]}
                                        onPress={() => navigation.navigate("EditEvent", { eventId: ev.eventId })}>
                                        <Ionicons name="create-outline" size={16} color={Colors.light.primary} />
                                        <Text style={styles.editText}>{t.myEvents.edit}</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={[styles.btn, styles.manageBtn]}
                                        onPress={() => navigation.navigate("ManageParticipantsScreen", { eventId: ev.eventId })}>
                                        <Ionicons name="people-outline" size={16} color={Colors.light.primary} />
                                        <Text style={styles.manageText}>{t.myEvents.participants}</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={[styles.btn, styles.deleteBtn]}
                                        onPress={() => handleDelete(ev.eventId)}>
                                        <Ionicons name="trash-outline" size={16} color={Colors.light.danger} />
                                    </TouchableOpacity>
                                </View>
                            )}
                            {tab === "JOINED" && (
                                <TouchableOpacity style={styles.leaveBtn} onPress={() => leave(ev.eventId)}>
                                    <Text style={styles.leaveText}>{t.myEvents.leaveEvent}</Text>
                                </TouchableOpacity>
                            )}
                            {tab === "PENDING" && (
                                <TouchableOpacity style={styles.leaveBtn} onPress={() => cancel(ev.eventId)}>
                                    <Text style={styles.leaveText}>{t.myEvents.cancelRequest}</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    ))}
                </ScrollView>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background },
    header: { fontSize: 24, fontWeight: "800", paddingHorizontal: Spacing.lg, paddingTop: Spacing.md },
    tabs: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: Colors.light.border, marginTop: 8 },
    tab: { flex: 1, alignItems: "center", paddingVertical: 12 },
    tabText: { color: Colors.light.muted, fontWeight: "600" },
    tabActive: { color: Colors.light.primary },
    underline: { height: 2, backgroundColor: Colors.light.primary, width: "70%", marginTop: 8 },
    badge: { backgroundColor: Colors.light.primary, borderRadius: 10, paddingHorizontal: 6, minWidth: 18, alignItems: "center" },
    badgeText: { color: Colors.light.white, fontSize: 11, fontWeight: "700" },
    empty: { color: Colors.light.muted, textAlign: "center", marginTop: 30 },
    actions: { flexDirection: "row", gap: 10, marginTop: 8, marginBottom: 8 },
    btn: { flex: 1, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, borderRadius: 12, padding: 12 },
    editBtn: { backgroundColor: Colors.light.white, borderWidth: 1, borderColor: Colors.light.border },
    editText: { color: Colors.light.primary, fontWeight: "700" },
    manageBtn: { backgroundColor: Colors.light.primaryTintLight },
    manageText: { color: Colors.light.primary, fontWeight: "700" },
    leaveBtn: {
        marginTop: 8, marginBottom: 8, borderRadius: 12, padding: 12, alignItems: "center",
        backgroundColor: Colors.light.dangerSoft, borderWidth: 1, borderColor: Colors.light.dangerBorder,
    },
    leaveText: { color: Colors.light.danger, fontWeight: "700" },
    deleteBtn: { flex: 0, paddingHorizontal: 14, backgroundColor: Colors.light.dangerSoft, borderWidth: 1, borderColor: Colors.light.dangerBorder },
});
