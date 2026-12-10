import { StyleSheet, Text, View } from "react-native";

import { Radius } from "@/src/theme/radius";

//small read-only colored pill (status, role, provider)
//selectable chips live in FilterChip.tsx
export function StatusChip({ label, color, background }: { label: string; color: string; background: string }) {
    return (
        <View style={[styles.status, { backgroundColor: background }]}>
            <Text style={[styles.statusText, { color }]} numberOfLines={1}>{label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    status: { borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 4, alignSelf: "flex-start" },
    statusText: { fontSize: 11, fontWeight: "800" },
});
