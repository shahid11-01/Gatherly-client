import { ScrollView, StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from "react-native";

import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";

//Every selectable chip in the app (admin filters, home categories, form pickers, language) uses this size.
//The size never depends on the screen, the label or the selected state: only the colors change.
export const CHIP_HEIGHT = 40;
const CHIP_MIN_WIDTH = 56;
const CHIP_PADDING_X = 16;
const ROW_PADDING_Y = Spacing.xs;
//the row has a fixed height too, so a flex parent can never stretch it
export const CHIP_ROW_HEIGHT = CHIP_HEIGHT + ROW_PADDING_Y * 2;

export interface ChipOption<T> {
    value: T;
    label: string;
}

export function FilterChip({ label, selected, onPress }: {
    label: string;
    selected: boolean;
    onPress: () => void;
}) {
    return (
        <TouchableOpacity
            onPress={onPress}
            style={[styles.chip, selected && styles.chipSelected]}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={label}
        >
            {/* one line only; the font scale is capped so the label always fits the fixed height */}
            <Text style={[styles.text, selected && styles.textSelected]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
                {label}
            </Text>
        </TouchableOpacity>
    );
}

interface ChipGroupProps<T> {
    options: ChipOption<T>[];
    value: T;
    onChange: (value: T) => void;
}

function renderChips<T extends string | null>({ options, value, onChange }: ChipGroupProps<T>) {
    return options.map((option) => (
        <FilterChip
            key={String(option.value)}
            label={option.label}
            selected={option.value === value}
            onPress={() => onChange(option.value)}
        />
    ));
}

//single-line, horizontally scrolling row of chips (list filters)
//inset: horizontal padding at both ends (0 when the parent is already padded)
export function FilterChipRow<T extends string | null>({ inset = Spacing.lg, style, ...group }: ChipGroupProps<T> & {
    inset?: number;
    style?: StyleProp<ViewStyle>;
}) {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={[styles.row, style]}
            contentContainerStyle={[styles.rowContent, { paddingHorizontal: inset }]}
        >
            {renderChips(group)}
        </ScrollView>
    );
}

//wrapping group of chips (form pickers where every option should be visible at once)
export function FilterChipGroup<T extends string | null>({ style, ...group }: ChipGroupProps<T> & {
    style?: StyleProp<ViewStyle>;
}) {
    return <View style={[styles.wrap, style]}>{renderChips(group)}</View>;
}

const styles = StyleSheet.create({
    chip: {
        height: CHIP_HEIGHT,
        minWidth: CHIP_MIN_WIDTH,
        paddingHorizontal: CHIP_PADDING_X,
        borderRadius: CHIP_HEIGHT / 2,
        borderWidth: 1,
        borderColor: Colors.light.border,
        backgroundColor: Colors.light.surface,
        alignItems: "center",
        justifyContent: "center",
        alignSelf: "center",
        flexGrow: 0,
        flexShrink: 0,
    },
    chipSelected: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
    text: { fontSize: 14, fontWeight: "600", color: Colors.light.textBody, includeFontPadding: false },
    textSelected: { color: Colors.light.white },
    row: { flexGrow: 0, flexShrink: 0, height: CHIP_ROW_HEIGHT },
    rowContent: { alignItems: "center", gap: Spacing.sm, paddingVertical: ROW_PADDING_Y },
    wrap: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: Spacing.sm },
});
