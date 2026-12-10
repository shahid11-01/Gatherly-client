import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { ReactNode } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useLanguage } from "@/src/context/LangaugeContext";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";

interface AdminHeaderProps {
    title: string;
    subtitle?: string;
    //stack screens show a back button; tab screens don't
    back?: boolean;
    right?: ReactNode;
}

export default function AdminHeader({ title, subtitle, back = false, right }: AdminHeaderProps) {
    const navigation = useNavigation();
    const { t } = useLanguage();
    return (
        <View style={styles.row}>
            {back && (
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back} hitSlop={8}
                    accessibilityRole="button" accessibilityLabel={t.common.goBack}>
                    <Ionicons name="chevron-back" size={24} color={Colors.light.text} />
                </TouchableOpacity>
            )}
            <View style={{ flex: 1 }}>
                <Text style={[styles.title, back && styles.titleSmall]} numberOfLines={1}>{title}</Text>
                {subtitle ? <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
            </View>
            {right}
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row", alignItems: "center", gap: Spacing.sm,
        paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm, paddingBottom: Spacing.sm,
    },
    back: { width: 40, height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center", marginLeft: -Spacing.sm },
    title: { fontSize: 26, fontWeight: "800", color: Colors.light.text },
    titleSmall: { fontSize: 20 },
    subtitle: { color: Colors.light.textSecondary, marginTop: 2 },
});
