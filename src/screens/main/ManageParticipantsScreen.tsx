import { Ionicons } from "@expo/vector-icons";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getErrorMessage, logError } from "@/src/api/errors";
import ErrorState from "@/src/components/ui/ErrorState";
import Loading from "@/src/components/ui/Loading";
import { useLanguage } from "@/src/context/LangaugeContext";
import { fmt, Translation } from "@/src/localization";
import * as participantService from "@/src/services/participantService";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";
import { AppStackParamList } from "@/src/types/navigation";
import { ParticipantResponse, ParticipantStatus } from "@/src/types/participant";
import { emitDataChanged } from "@/src/utils/dataEvents";
import { timeAgo } from "@/src/utils/date";

const TABS: ParticipantStatus[] = ["PENDING", "APPROVED", "REJECTED"];

function tabLabel(status: ParticipantStatus, t: Translation): string {
    if (status === "PENDING") return t.participants.pending;
    if (status === "APPROVED") return t.participants.approved;
    return t.participants.declined;
}

function emptyLabel(status: ParticipantStatus, t: Translation): string {
    if (status === "PENDING") return t.participants.noPending;
    if (status === "APPROVED") return t.participants.noApproved;
    return t.participants.noDeclined;
}

export default function ManageParticipantsScreen() {
    const route = useRoute<RouteProp<AppStackParamList, "ManageParticipantsScreen">>();
    const navigation = useNavigation();
    const { t } = useLanguage();
    const { eventId } = route.params;

    const [all, setAll] = useState<ParticipantResponse[] | null>(null);
    //raw error; translated at render time
    const [error, setError] = useState<unknown>(null);
    const [busyUserId, setBusyUserId] = useState<number | null>(null);
    const [tab, setTab] = useState<ParticipantStatus>("PENDING");

    const load = useCallback(async () => {
        try {
            setError(null);
            setAll(await participantService.getParticipants(eventId));
        } catch (e) {
            logError("participants", e);
            setError(e);
        }
    }, [eventId]);

    useEffect(() => { load(); }, [load]);

    //runs one approve/decline/remove action, then reloads the list. The participant count shown on the
    //event screens changes too, so every mounted event list/detail is told to reload ("events").
    //A failed action also reloads: the list may be out of date (e.g. someone else was approved meanwhile).
    const runAction = async (userId: number, action: () => Promise<void>, failMessage: string) => {
        if (busyUserId !== null) return;
        try {
            setBusyUserId(userId);
            await action();
            emitDataChanged("events");
        } catch (e) {
            logError("participantAction", e);
            alert(getErrorMessage(e, t, failMessage));
        } finally {
            await load();
            setBusyUserId(null);
        }
    };

    const approve = (userId: number) =>
        runAction(userId, () => participantService.approveRequest(userId, eventId), t.participants.approveFailed);
    const decline = (userId: number) =>
        runAction(userId, () => participantService.rejectRequest(userId, eventId), t.participants.declineFailed);
    const remove = (userId: number, userName: string) =>
        Alert.alert(t.participants.removeTitle, fmt(t.participants.removeConfirm, { name: userName }), [
            { text: t.common.cancel, style: "cancel" },
            {
                text: t.participants.remove,
                style: "destructive",
                onPress: () => runAction(userId, () => participantService.deleteParticipant(userId, eventId), t.participants.removeFailed),
            },
        ]);

    const errorMessage = error ? getErrorMessage(error, t, t.participants.loadFailed) : null;

    if (!all) {
        return (
            <SafeAreaView style={styles.container} edges={["top"]}>
                {errorMessage
                    ? <ErrorState message={errorMessage} onRetry={load} onBack={() => navigation.goBack()} />
                    : <Loading />}
            </SafeAreaView>
        );
    }

    const list = all.filter((p) => p.status === tab);
    const countBy = (s: ParticipantStatus) => all.filter((p) => p.status === s).length;

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={22} color={Colors.light.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{t.participants.title}</Text>
                <View style={styles.headerBadge}>
                    <Text style={styles.headerBadgeText}>{countBy("PENDING")}</Text>
                </View>
            </View>

            {/* Tabs */}
            <View style={styles.tabs}>
                {TABS.map((status) => {
                    const active = tab === status;
                    return (
                        <TouchableOpacity key={status} style={styles.tab} onPress={() => setTab(status)}>
                            <Text style={[styles.tabText, active && styles.tabTextActive]}>
                                {tabLabel(status, t)} ({countBy(status)})
                            </Text>
                            {active && <View style={styles.tabUnderline} />}
                        </TouchableOpacity>
                    );
                })}
            </View>

            <ScrollView contentContainerStyle={{ padding: Spacing.lg }}>
                {errorMessage && <ErrorState compact message={errorMessage} onRetry={load} />}
                {list.length === 0 ? (
                    <Text style={styles.empty}>{emptyLabel(tab, t)}</Text>
                ) : (
                    list.map((p) => (
                        <View key={p.participantId} style={styles.card}>
                            <View style={styles.row}>
                                <View style={styles.avatar}>
                                    <Ionicons name="person" size={20} color={Colors.light.muted} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.name}>{p.userName}</Text>
                                    <Text style={styles.meta}>{timeAgo(p.requestedAt, t)}</Text>
                                </View>
                            </View>

                            {/* Actions differ per tab */}
                            {tab === "PENDING" && (
                                <View style={styles.actions}>
                                    <TouchableOpacity style={[styles.btn, styles.declineBtn]} onPress={() => decline(p.userId)}>
                                        <Text style={styles.declineText}>{t.participants.decline}</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={[styles.btn, styles.approveBtn]} onPress={() => approve(p.userId)}>
                                        <Text style={styles.approveText}>{t.participants.approve}</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                            {tab === "APPROVED" && (
                                <TouchableOpacity style={styles.iconBtn} onPress={() => remove(p.userId, p.userName)}
                                    accessibilityLabel={t.participants.remove} disabled={busyUserId !== null}>
                                    <Ionicons name="person-remove-outline" size={18} color={Colors.light.danger} />
                                </TouchableOpacity>
                            )}
                            {tab === "REJECTED" && (
                                <TouchableOpacity style={[styles.btn, styles.approveInstead]} onPress={() => approve(p.userId)}>
                                    <Text style={styles.approveInsteadText}>{t.participants.approveInstead}</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    ))
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background },
    header: { flexDirection: "row", alignItems: "center", padding: Spacing.lg, gap: 12 },
    headerTitle: { flex: 1, textAlign: "center", fontSize: 18, fontWeight: "800" },
    headerBadge: { backgroundColor: Colors.light.primaryTint, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 2 },
    headerBadgeText: { color: Colors.light.primary, fontWeight: "700" },
    tabs: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: Colors.light.border },
    tab: { flex: 1, alignItems: "center", paddingVertical: 12 },
    tabText: { color: Colors.light.muted, fontWeight: "600" },
    tabTextActive: { color: Colors.light.primary },
    tabUnderline: { height: 2, backgroundColor: Colors.light.primary, width: "80%", marginTop: 8 },
    empty: { color: Colors.light.muted, textAlign: "center", marginTop: 30 },
    card: { backgroundColor: Colors.light.white, borderRadius: 14, padding: 14, marginBottom: 12, shadowColor: Colors.light.black, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
    row: { flexDirection: "row", alignItems: "center", gap: 12 },
    avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.light.surfaceMuted, justifyContent: "center", alignItems: "center" },
    name: { fontSize: 15, fontWeight: "700" },
    meta: { color: Colors.light.muted, fontSize: 12, marginTop: 2 },
    actions: { flexDirection: "row", gap: 10, marginTop: 12 },
    btn: { flex: 1, borderRadius: 12, padding: 12, alignItems: "center" },
    declineBtn: { backgroundColor: Colors.light.dangerSoft, borderWidth: 1, borderColor: Colors.light.dangerBorder },
    declineText: { color: Colors.light.danger, fontWeight: "700" },
    approveBtn: { backgroundColor: Colors.light.primary },
    approveText: { color: Colors.light.white, fontWeight: "700" },
    iconBtn: { alignSelf: "flex-end", backgroundColor: Colors.light.dangerSoft, borderRadius: 20, padding: 8, marginTop: -32 },
    approveInstead: { marginTop: 12, backgroundColor: Colors.light.white, borderWidth: 1, borderColor: Colors.light.primary },
    approveInsteadText: { color: Colors.light.primary, fontWeight: "700" },
});
