import { useEffect, useRef } from "react";
import { Animated, DimensionValue, StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { Colors } from "@/src/theme/colors";
import { Radius } from "@/src/theme/radius";
import { Spacing } from "@/src/theme/spacing";

interface SkeletonProps {
    width?: DimensionValue;
    height?: number;
    radius?: number;
    style?: StyleProp<ViewStyle>;
}

//pulsing placeholder shown while the first data loads
export function Skeleton({ width = "100%", height = 14, radius = Radius.sm, style }: SkeletonProps) {
    const opacity = useRef(new Animated.Value(0.5)).current;

    useEffect(() => {
        const loop = Animated.loop(Animated.sequence([
            Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
        ]));
        loop.start();
        return () => loop.stop();
    }, [opacity]);

    return (
        <Animated.View
            style={[{ width, height, borderRadius: radius, backgroundColor: Colors.light.border, opacity }, style]}
        />
    );
}

//rows that look like a list item (avatar / thumbnail + two lines)
export function ListSkeleton({ rows = 6, square = false }: { rows?: number; square?: boolean }) {
    return (
        <View style={styles.list}>
            {Array.from({ length: rows }, (_, i) => (
                <View key={i} style={styles.row}>
                    <Skeleton width={48} height={48} radius={square ? Radius.md : 24} />
                    <View style={styles.lines}>
                        <Skeleton width="60%" height={14} />
                        <Skeleton width="85%" height={12} />
                    </View>
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    list: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm },
    row: {
        flexDirection: "row", alignItems: "center", gap: Spacing.md, padding: Spacing.md,
        backgroundColor: Colors.light.surface, borderRadius: Radius.lg, marginBottom: Spacing.sm,
    },
    lines: { flex: 1, gap: Spacing.sm },
});
