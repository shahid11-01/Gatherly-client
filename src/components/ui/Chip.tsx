import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { Colors } from "@/src/theme/colors";
import { Radius } from "@/src/theme/radius";
import { Spacing } from "@/src/theme/spacing";

//small read-only colored pill (status, role, provider)
export function StatusChip({ label, color, background }: { label: string; color: string; background: string }) {
    return (
        <View style={[styles.status, { backgroundColor: background }]}>
            <Text style={[styles.statusText, { color }]} numberOfLines={1}>{label}</Text>
        </View>
    );
}

export interface ChipOption<T> {
    value: T;
    label: string;
}

//horizontal row of selectable filter chips (single choice)
export function FilterChips<T extends string | null>({ options, value, onChange, scroll = true }: {
    options: ChipOption<T>[];
    value: T;
    onChange: (value: T) => void;
    scroll?: boolean;
}) {
    const chips = options.map((option) => {
        const active = option.value === value;
        return (
            <TouchableOpacity
                key={String(option.value)}
                onPress={() => onChange(option.value)}
                style={[styles.chip, active && styles.chipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
            >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{option.label}</Text>
            </TouchableOpacity>
        );
    });

    if (!scroll) return <View style={styles.wrap}>{chips}</View>;
    return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}
            keyboardShouldPersistTaps="handled">
            {chips}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    status: { borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 4, alignSelf: "flex-start" },
    statusText: { fontSize: 11, fontWeight: "800" },
    row: { gap: Spacing.sm, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm },
    wrap: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
    chip: {
        minHeight: 36, justifyContent: "center",
        paddingHorizontal: 14, borderRadius: Radius.full,
        backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Colors.light.border,
    },
    chipActive: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
    chipText: { color: Colors.light.textBody, fontWeight: "600", fontSize: 13 },
    chipTextActive: { color: Colors.light.white },
});
