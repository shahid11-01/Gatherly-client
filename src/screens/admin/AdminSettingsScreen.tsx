import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AdminHeader from "@/src/components/admin/AdminHeader";
import Avatar from "@/src/components/admin/Avatar";
import { StatusChip } from "@/src/components/ui/Chip";
import ConfirmDialog from "@/src/components/ui/ConfirmDialog";
import { ROLE_COLORS } from "@/src/constants/statusColors";
import { useAuth } from "@/src/context/AuthContext";
import { useLanguage } from "@/src/context/LangaugeContext";
import { language } from "@/src/localization";
import { Colors } from "@/src/theme/colors";
import { Radius } from "@/src/theme/radius";
import { Shadow } from "@/src/theme/shadow";
import { Spacing } from "@/src/theme/spacing";

//each option shows its native name, so it can be found whatever language is active
const LANGUAGE_OPTIONS: { code: language; label: string }[] = [
    { code: "en", label: "English" },
    { code: "ko", label: "한국어" },
    { code: "az", label: "Azərbaycan dili" },
];

export default function AdminSettingsScreen() {
    const { user, logout } = useAuth();
    const { t, language: current, setLanguage } = useLanguage();
    const [confirmLogout, setConfirmLogout] = useState(false);

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <AdminHeader title={t.adminSettings.title} />
            <ScrollView contentContainerStyle={styles.scroll}>
                <Text style={styles.section}>{t.adminSettings.account}</Text>
                <View style={[styles.card, styles.account]}>
                    <Avatar uri={user?.profileImageUrl} size={56} />
                    <View style={{ flex: 1 }}>
                        <Text style={styles.name} numberOfLines={1}>{user?.userName}</Text>
                        <Text style={styles.email} numberOfLines={1}>{user?.email}</Text>
                        <View style={{ marginTop: 6 }}>
                            <StatusChip label={t.adminSettings.administrator} {...ROLE_COLORS.ADMIN} />
                        </View>
                    </View>
                </View>

                <Text style={styles.section}>{t.adminSettings.language}</Text>
                <View style={styles.card}>
                    {LANGUAGE_OPTIONS.map((opt, i) => {
                        const active = opt.code === current;
                        return (
                            <TouchableOpacity
                                key={opt.code}
                                style={[styles.langRow, i > 0 && styles.divider]}
                                onPress={() => setLanguage(opt.code)}
                                accessibilityRole="radio"
                                accessibilityState={{ selected: active }}
                            >
                                <Text style={[styles.langText, active && styles.langActive]}>{opt.label}</Text>
                                {active && <Ionicons name="checkmark-circle" size={22} color={Colors.light.primary} />}
                            </TouchableOpacity>
                        );
                    })}
                </View>

                <TouchableOpacity style={styles.logout} onPress={() => setConfirmLogout(true)} accessibilityRole="button">
                    <Ionicons name="log-out-outline" size={20} color={Colors.light.danger} />
                    <Text style={styles.logoutText}>{t.adminSettings.logout}</Text>
                </TouchableOpacity>
            </ScrollView>

            <ConfirmDialog
                visible={confirmLogout}
                title={t.adminSettings.logout}
                message={t.adminSettings.logoutConfirm}
                confirmLabel={t.adminSettings.logout}
                destructive
                onConfirm={() => {
                    setConfirmLogout(false);
                    //clears tokens and auth state; RootNavigator then mounts the Login stack from scratch
                    logout();
                }}
                onCancel={() => setConfirmLogout(false)}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background },
    scroll: { padding: Spacing.lg, paddingTop: 0, paddingBottom: Spacing.xxl },
    section: {
        fontSize: 13, fontWeight: "700", color: Colors.light.textSecondary, textTransform: "uppercase",
        marginTop: Spacing.lg, marginBottom: Spacing.sm,
    },
    card: {
        backgroundColor: Colors.light.surface, borderRadius: Radius.lg, paddingHorizontal: Spacing.md,
        ...Shadow.card, shadowOpacity: 0.05, elevation: 2,
    },
    account: { flexDirection: "row", alignItems: "center", gap: Spacing.md, paddingVertical: Spacing.md },
    name: { fontSize: 17, fontWeight: "800", color: Colors.light.text },
    email: { color: Colors.light.textSecondary, marginTop: 2 },
    langRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 54 },
    divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.light.border },
    langText: { fontSize: 16, color: Colors.light.text },
    langActive: { fontWeight: "700", color: Colors.light.primary },
    logout: {
        flexDirection: "row", gap: Spacing.sm, justifyContent: "center", alignItems: "center",
        marginTop: Spacing.xl, minHeight: 52, borderRadius: Radius.md,
        backgroundColor: Colors.light.dangerSoft, borderWidth: 1, borderColor: Colors.light.dangerBorder,
    },
    logoutText: { color: Colors.light.danger, fontWeight: "700", fontSize: 16 },
});
