import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useCallback, useState } from "react";
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getErrorMessage, logError } from "@/src/api/errors";
import EventCard from "@/src/components/common/EventCard";
import ErrorState from "@/src/components/ui/ErrorState";
import { useAuth } from "@/src/context/AuthContext";
import * as eventService from "@/src/services/eventService";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";
import { EventResponse } from "@/src/types/event";
import { AppStackParamList } from "@/src/types/navigation";

export default function ProfileScreen() {
    const { user, logout, refreshUser } = useAuth();
    const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();

    const [hosted, setHosted] = useState<EventResponse[]>([]);
    const [hostedCount, setHostedCount] = useState(0);
    const [joinedCount, setJoinedCount] = useState(0);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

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
            setError(getErrorMessage(e, "Could not load your events."));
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
                    <Text style={styles.header}>Profile</Text>
                    <View style={{ flexDirection: "row", gap: 12 }}>
                        {user?.role === "ADMIN" && (
                            <TouchableOpacity onPress={() => navigation.navigate("AdminDashboard")}>
                                <Ionicons name="shield-checkmark-outline" size={22} color={Colors.light.textBody} />
                            </TouchableOpacity>
                        )}
                        <TouchableOpacity onPress={() => navigation.navigate("EditProfileScreen")}>
                            <Ionicons name="create-outline" size={22} color={Colors.light.textBody} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={logout}>
                            <Ionicons name="log-out-outline" size={22} color={Colors.light.textBody} />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* User */}
                <View style={styles.userRow}>
                    <View style={styles.avatar}>
                        {user?.profileImageUrl
                            ? <Image source={{ uri: user.profileImageUrl }} style={styles.avatarImg} />
                            : <Ionicons name="person" size={28} color={Colors.light.muted} />}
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
                        <Text style={styles.statLabel}>Hosted</Text>
                    </View>
                    <View style={styles.statBox}>
                        <Text style={styles.statNum}>{joinedCount}</Text>
                        <Text style={styles.statLabel}>Joined</Text>
                    </View>
                </View>

                {/* Hosted events */}
                <Text style={styles.section}>Hosted Events</Text>
                {loading ? (
                    <ActivityIndicator color={Colors.light.primary} style={{ marginTop: 20 }} />
                ) : error ? (
                    <ErrorState compact message={error} onRetry={load} />
                ) : hosted.length === 0
                    ? <Text style={styles.empty}>No hosted events yet</Text>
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
    name: { fontSize: 20, fontWeight: "800" },
    email: { color: Colors.light.textSecondary },
    stats: { flexDirection: "row", gap: 12, marginTop: Spacing.lg },
    statBox: { flex: 1, backgroundColor: Colors.light.background, borderRadius: 12, padding: 16, alignItems: "center" },
    statNum: { fontSize: 22, fontWeight: "800", color: Colors.light.primary },
    statLabel: { color: Colors.light.textSecondary, marginTop: 2 },
    section: { fontSize: 18, fontWeight: "700", marginTop: Spacing.xl, marginBottom: 10 },
    empty: { color: Colors.light.muted, textAlign: "center", marginTop: 20 },
});