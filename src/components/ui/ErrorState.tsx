import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useLanguage } from "@/src/context/LangaugeContext";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";

interface ErrorStateProps {
    message: string;
    onRetry?: () => void;
    //shown on full-screen errors of stack screens (no header), so the user is never stuck
    onBack?: () => void;
    //compact = inline inside a list instead of filling the screen
    compact?: boolean;
}

export default function ErrorState({ message, onRetry, onBack, compact = false }: ErrorStateProps) {
    const { t } = useLanguage();
    return (
        <View style={[styles.container, !compact && styles.full]}>
            <Ionicons name="alert-circle-outline" size={compact ? 22 : 36} color={Colors.light.danger} />
            <Text style={styles.message}>{message}</Text>
            {onRetry && (
                <TouchableOpacity style={styles.retry} onPress={onRetry}>
                    <Text style={styles.retryText}>{t.common.tryAgain}</Text>
                </TouchableOpacity>
            )}
            {onBack && (
                <TouchableOpacity onPress={onBack} hitSlop={8}>
                    <Text style={styles.back}>{t.common.goBack}</Text>
                </TouchableOpacity>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { alignItems: "center", padding: Spacing.lg, gap: Spacing.sm },
    full: { flex: 1, justifyContent: "center" },
    message: { color: Colors.light.textSecondary, textAlign: "center" },
    retry: {
        marginTop: Spacing.xs, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
        borderRadius: 10, borderWidth: 1, borderColor: Colors.light.primary,
    },
    retryText: { color: Colors.light.primary, fontWeight: "700" },
    back: { color: Colors.light.textSecondary, marginTop: Spacing.sm },
});
