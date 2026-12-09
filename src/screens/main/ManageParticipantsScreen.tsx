import { Ionicons } from "@expo/vector-icons";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getErrorMessage, logError } from "@/src/api/errors";
import ErrorState from "@/src/components/ui/ErrorState";
import Loading from "@/src/components/ui/Loading";
import * as participantService from "@/src/services/participantService";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";
import { AppStackParamList } from "@/src/types/navigation";
import { ParticipantResponse, ParticipantStatus } from "@/src/types/participant";
import { timeAgo } from "@/src/utils/date";

const TABS: { label: string; value: ParticipantStatus }[] = [
    { label: "Pending", value: "PENDING" },
    { label: "Approved", value: "APPROVED" },
    { label: "Declined", value: "REJECTED" },
];

export default function ManageParticipantsScreen() {
    const route = useRoute<RouteProp<AppStackParamList, "ManageParticipantsScreen">>();
    const navigation = useNavigation();
    const { eventId } = route.params;

    const [all, setAll] = useState<ParticipantResponse[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [busyUserId, setBusyUserId] = useState<number | null>(null);
    const [tab, setTab] = useState<ParticipantStatus>("PENDING");

    const load = useCallback(async () => {
        try {
            setError(null);
            setAll(await participantService.getParticipants(eventId));
        } catch (e) {
            logError("participants", e);
            setError(getErrorMessage(e, "Could not load participants."));
        }
    }, [eventId]);

    useEffect(() => { load(); }, [load]);

    //runs one approve/decline/remove action, then reloads the list
    const runAction = async (userId: number, action: () => Promise<void>, failMessage: string) => {
        if (busyUserId !== null) return;
        try {
            setBusyUserId(userId);
            await action();
            await load();
        } catch (e) {
            logError(failMessage, e);
            alert(getErrorMessage(e, failMessage));
        } finally {
            setBusyUserId(null);
        }
    };

    const approve = (userId: number) => runAction(userId, () => participantService.approveRequest(userId, eventId), "승인 실패");
    const decline = (userId: number) => runAction(userId, () => participantService.rejectRequest(userId, eventId), "거절 실패");
    const remove = (userId: number) => runAction(userId, () => participantService.deleteParticipant(userId, eventId), "삭제 실패");

    if (!all) {
        return (
            <SafeAreaView style={styles.container} edges={["top"]}>
                {error
                    ? <ErrorState message={error} onRetry={load} onBack={() => navigation.goBack()} />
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
                <Text style={styles.headerTitle}>Participants</Text>
                <View style={styles.headerBadge}>
                    <Text style={styles.headerBadgeText}>{countBy("PENDING")}</Text>
                </View>
            </View>

            {/* Tabs */}
            <View style={styles.tabs}>
                {TABS.map((t) => {
                    const active = tab === t.value;
                    return (
                        <TouchableOpacity key={t.value} style={styles.tab} onPress={() => setTab(t.value)}>
                            <Text style={[styles.tabText, active && styles.tabTextActive]}>
                                {t.label} ({countBy(t.value)})
                            </Text>
                            {active && <View style={styles.tabUnderline} />}
                        </TouchableOpacity>
                    );
                })}
            </View>

            <ScrollView contentContainerStyle={{ padding: Spacing.lg }}>
                {error && <ErrorState compact message={error} onRetry={load} />}
                {list.length === 0 ? (
                    <Text style={styles.empty}>No {tab.toLowerCase()} requests</Text>
                ) : (
                    list.map((p) => (
                        <View key={p.participantId} style={styles.card}>
                            <View style={styles.row}>
                                <View style={styles.avatar}>
                                    <Ionicons name="person" size={20} color={Colors.light.muted} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.name}>{p.userName}</Text>
                                    <Text style={styles.meta}>{timeAgo(p.requestedAt)}</Text>
                                </View>
                            </View>

                            {/* Actions differ per tab */}
                            {tab === "PENDING" && (
                                <View style={styles.actions}>
                                    <TouchableOpacity style={[styles.btn, styles.declineBtn]} onPress={() => decline(p.userId)}>
                                        <Text style={styles.declineText}>Decline</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={[styles.btn, styles.approveBtn]} onPress={() => approve(p.userId)}>
                                        <Text style={styles.approveText}>Approve</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                            {tab === "APPROVED" && (
                                <TouchableOpacity style={styles.iconBtn} onPress={() => remove(p.userId)}>
                                    <Ionicons name="person-remove-outline" size={18} color={Colors.light.danger} />
                                </TouchableOpacity>
                            )}
                            {tab === "REJECTED" && (
                                <TouchableOpacity style={[styles.btn, styles.approveInstead]} onPress={() => approve(p.userId)}>
                                    <Text style={styles.approveInsteadText}>Approve Instead</Text>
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
