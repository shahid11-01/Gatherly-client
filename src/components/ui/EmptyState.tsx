import { Ionicons } from "@expo/vector-icons";
import { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";

interface EmptyStateProps {
    icon?: keyof typeof Ionicons.glyphMap;
    title: string;
    subtitle?: string;
    action?: ReactNode;
}

export default function EmptyState({ icon = "file-tray-outline", title, subtitle, action }: EmptyStateProps) {
    return (
        <View style={styles.container}>
            <View style={styles.iconWrap}>
                <Ionicons name={icon} size={30} color={Colors.light.primary} />
            </View>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            {action}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { alignItems: "center", paddingVertical: Spacing.xxl, paddingHorizontal: Spacing.lg, gap: Spacing.sm },
    iconWrap: {
        width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.light.primarySoft,
        justifyContent: "center", alignItems: "center", marginBottom: Spacing.xs,
    },
    title: { fontSize: 16, fontWeight: "700", color: Colors.light.text, textAlign: "center" },
    subtitle: { color: Colors.light.textSecondary, textAlign: "center", lineHeight: 20 },
});
