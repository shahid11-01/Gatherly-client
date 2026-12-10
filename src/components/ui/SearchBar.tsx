import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { StyleSheet, TextInput, TouchableOpacity, View } from "react-native";

import { Colors } from "@/src/theme/colors";
import { Radius } from "@/src/theme/radius";
import { Spacing } from "@/src/theme/spacing";

interface SearchBarProps {
    placeholder: string;
    //called with the trimmed text, 400 ms after typing stops
    onSearch: (keyword: string) => void;
}

export default function SearchBar({ placeholder, onSearch }: SearchBarProps) {
    const [text, setText] = useState("");

    useEffect(() => {
        const timer = setTimeout(() => onSearch(text.trim()), 400);
        return () => clearTimeout(timer);
    }, [text, onSearch]);

    return (
        <View style={styles.box}>
            <Ionicons name="search" size={18} color={Colors.light.textSecondary} />
            <TextInput
                style={styles.input}
                placeholder={placeholder}
                placeholderTextColor={Colors.light.muted}
                value={text}
                onChangeText={setText}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                accessibilityLabel={placeholder}
            />
            {text.length > 0 && (
                <TouchableOpacity onPress={() => setText("")} hitSlop={10} accessibilityRole="button">
                    <Ionicons name="close-circle" size={18} color={Colors.light.textSecondary} />
                </TouchableOpacity>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    box: {
        flexDirection: "row", alignItems: "center", gap: Spacing.sm, marginHorizontal: Spacing.lg,
        backgroundColor: Colors.light.surface, borderRadius: Radius.md, borderWidth: 1,
        borderColor: Colors.light.border, paddingHorizontal: 12, height: 46,
    },
    input: { flex: 1, color: Colors.light.text, fontSize: 15 },
});
