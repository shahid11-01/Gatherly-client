import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getErrorMessage, logError } from "@/src/api/errors";
import EventCard from "@/src/components/common/EventCard";
import ErrorState from "@/src/components/ui/ErrorState";
import RemoteImage from "@/src/components/ui/RemoteImage";
import { useAuth } from "@/src/context/AuthContext";
import { useLanguage } from "@/src/context/LangaugeContext";
import { language } from "@/src/localization";
import * as eventService from "@/src/services/eventService";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";
import { EventResponse } from "@/src/types/event";
import { AppStackParamList } from "@/src/types/navigation";

//each option shows its native name, so it can be found whatever language is active
const LANGUAGE_OPTIONS: { code: language; label: string }[] = [
    { code: "en", label: "English" },
    { code: "ko", label: "한국어" },
    { code: "az", label: "Azərbaycan dili" },
];

export default function ProfileScreen() {
    const { user, logout, refreshUser } = useAuth();
    const { t, language: currentLanguage, setLanguage } = useLanguage();
    const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();

    const [hosted, setHosted] = useState<EventResponse[]>([]);
    const [hostedCount, setHostedCount] = useState(0);
    const [joinedCount, setJoinedCount] = useState(0);

    const [loading, setLoading] = useState(true);
    //raw error; translated at render time
    const [error, setError] = useState<unknown>(null);

    const load = useCallback(async () => {
        try {
            setError(null);
            await refreshUser();
            const [h, j] = await Promise.all([eventService.getHosted(0), eventService.getJoined(0)]);
            setHosted(h.events);
            setHostedCount(h.total);
            setJoinedCount(j.total);
        } catch (e) {
            logError("profile", e);
            setError(e);
        } finally {
            setLoading(false);
        }
    }, [refreshUser]);

    // reload every time the Profile tab gains focus
    useFocusEffect(useCallback(() => { load(); }, [load]));

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <ScrollView contentContainerStyle={{ padding: Spacing.lg }}>
                {/* Header */}
                <View style={styles.headerRow}>
                    <Text style={styles.header}>{t.profile.title}</Text>
                    <View style={{ flexDirection: "row", gap: 12 }}>
                        <TouchableOpacity onPress={() => navigation.navigate("EditProfileScreen")}>
                            <Ionicons name="create-outline" size={22} color={Colors.light.textBody} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={logout} accessibilityLabel={t.profile.logout}>
                            <Ionicons name="log-out-outline" size={22} color={Colors.light.textBody} />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* User */}
                <View style={styles.userRow}>
                    <View style={styles.avatar}>
                        <RemoteImage
                            uri={user?.profileImageUrl}
                            style={styles.avatarImg}
                            fallbackStyle={styles.avatarFallback}
                            fallback={<Ionicons name="person" size={28} color={Colors.light.muted} />}
                        />
                    </View>
                    <View>
                        <Text style={styles.name}>{user?.userName}</Text>
                        <Text style={styles.email}>{user?.email}</Text>
                    </View>
                </View>

                {/* Stats */}
                <View style={styles.stats}>
                    <View style={styles.statBox}>
                        <Text style={styles.statNum}>{hostedCount}</Text>
                        <Text style={styles.statLabel}>{t.profile.hosted}</Text>
                    </View>
                    <View style={styles.statBox}>
                        <Text style={styles.statNum}>{joinedCount}</Text>
                        <Text style={styles.statLabel}>{t.profile.joined}</Text>
                    </View>
                </View>

                {/* Support (admins use the separate admin area and never see this screen) */}
                {user?.role !== "ADMIN" && (
                    <TouchableOpacity style={styles.supportRow} onPress={() => navigation.navigate("Support")}
                        accessibilityRole="button">
                        <View style={styles.supportIcon}>
                            <Ionicons name="chatbubbles-outline" size={20} color={Colors.light.primary} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.supportTitle}>{t.support.contact}</Text>
                            <Text style={styles.supportSub}>{t.support.contactSubtitle}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.light.muted} />
                    </TouchableOpacity>
                )}

                {/* Language */}
                <Text style={styles.section}>{t.profile.language}</Text>
                <View style={styles.langRow}>
                    {LANGUAGE_OPTIONS.map((opt) => {
                        const active = opt.code === currentLanguage;
                        return (
                            <TouchableOpacity
                                key={opt.code}
                                style={[styles.langChip, active && styles.langChipActive]}
                                onPress={() => setLanguage(opt.code)}
                                accessibilityState={{ selected: active }}
                            >
                                <Text style={[styles.langText, active && styles.langTextActive]}>{opt.label}</Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {/* Hosted events */}
                <Text style={styles.section}>{t.profile.hostedEvents}</Text>
                {loading ? (
                    <ActivityIndicator color={Colors.light.primary} style={{ marginTop: 20 }} />
                ) : error ? (
                    <ErrorState compact message={getErrorMessage(error, t, t.profile.loadFailed)} onRetry={load} />
                ) : hosted.length === 0
                    ? <Text style={styles.empty}>{t.profile.noHostedEvents}</Text>
                    : hosted.map((ev) => (
                        <EventCard key={ev.eventId} event={ev}
                            onPress={() => navigation.navigate("HostedEventScreen", { eventId: ev.eventId })} />
                    ))}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background },
    headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    header: { fontSize: 24, fontWeight: "800" },
    userRow: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: Spacing.lg },
    avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.light.border, justifyContent: "center", alignItems: "center", overflow: "hidden" },
    avatarImg: { width: 64, height: 64, borderRadius: 32 },
    avatarFallback: { justifyContent: "center", alignItems: "center" },
    name: { fontSize: 20, fontWeight: "800" },
    email: { color: Colors.light.textSecondary },
    stats: { flexDirection: "row", gap: 12, marginTop: Spacing.lg },
    statBox: { flex: 1, backgroundColor: Colors.light.background, borderRadius: 12, padding: 16, alignItems: "center" },
    statNum: { fontSize: 22, fontWeight: "800", color: Colors.light.primary },
    statLabel: { color: Colors.light.textSecondary, marginTop: 2 },
    section: { fontSize: 18, fontWeight: "700", marginTop: Spacing.xl, marginBottom: 10 },
    empty: { color: Colors.light.muted, textAlign: "center", marginTop: 20 },
    langRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    langChip: {
        paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
        borderWidth: 1, borderColor: Colors.light.border, backgroundColor: Colors.light.white,
    },
    langChipActive: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
    langText: { color: Colors.light.textBody, fontWeight: "600" },
    langTextActive: { color: Colors.light.white },
    supportRow: {
        flexDirection: "row", alignItems: "center", gap: 12, marginTop: Spacing.lg, minHeight: 64,
        padding: 14, borderRadius: 14, backgroundColor: Colors.light.white,
        borderWidth: 1, borderColor: Colors.light.border,
    },
    supportIcon: {
        width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.light.primarySoft,
        justifyContent: "center", alignItems: "center",
    },
    supportTitle: { fontWeight: "700", fontSize: 16, color: Colors.light.text },
    supportSub: { color: Colors.light.textSecondary, fontSize: 13, marginTop: 2 },
});