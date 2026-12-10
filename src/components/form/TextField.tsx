import { KeyboardTypeOptions, StyleSheet, Text, TextInput, View } from "react-native";

import { Colors } from "@/src/theme/colors";
import { Radius } from "@/src/theme/radius";
import { Spacing } from "@/src/theme/spacing";

interface TextFieldProps {
    label: string;
    value: string;
    onChangeText: (text: string) => void;
    placeholder?: string;
    error?: string | null;
    //shows "12/100" under the field
    maxLength?: number;
    multiline?: boolean;
    editable?: boolean;
    hint?: string | null;
    keyboardType?: KeyboardTypeOptions;
    autoCapitalize?: "none" | "sentences" | "words" | "characters";
}

//labelled input with inline validation message and optional character counter
export default function TextField({
    label, value, onChangeText, placeholder, error, maxLength, multiline = false, editable = true,
    hint, keyboardType = "default", autoCapitalize = "sentences",
}: TextFieldProps) {
    return (
        <View style={styles.wrap}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
                style={[
                    styles.input,
                    multiline && styles.multiline,
                    !editable && styles.disabled,
                    error ? styles.inputError : null,
                ]}
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                placeholderTextColor={Colors.light.muted}
                multiline={multiline}
                editable={editable}
                keyboardType={keyboardType}
                autoCapitalize={autoCapitalize}
                maxLength={maxLength}
                accessibilityLabel={label}
            />
            <View style={styles.footer}>
                <Text style={error ? styles.error : styles.hint}>{error ?? hint ?? ""}</Text>
                {maxLength ? <Text style={styles.counter}>{value.length}/{maxLength}</Text> : null}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: { marginTop: Spacing.md },
    label: { fontWeight: "700", color: Colors.light.text, marginBottom: 6 },
    input: {
        borderWidth: 1, borderColor: Colors.light.border, borderRadius: Radius.md,
        paddingHorizontal: 14, paddingVertical: 12, minHeight: 48,
        backgroundColor: Colors.light.surface, color: Colors.light.text, fontSize: 15,
    },
    multiline: { minHeight: 120, textAlignVertical: "top" },
    disabled: { backgroundColor: Colors.light.surfaceMuted, color: Colors.light.textSecondary },
    inputError: { borderColor: Colors.light.danger },
    footer: { flexDirection: "row", justifyContent: "space-between", marginTop: 4, minHeight: 16, gap: Spacing.sm },
    error: { color: Colors.light.danger, fontSize: 12, flex: 1 },
    hint: { color: Colors.light.textSecondary, fontSize: 12, flex: 1 },
    counter: { color: Colors.light.muted, fontSize: 12 },
});
