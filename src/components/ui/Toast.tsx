import { Ionicons } from "@expo/vector-icons";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

import { Colors } from "@/src/theme/colors";
import { Radius } from "@/src/theme/radius";
import { Shadow } from "@/src/theme/shadow";
import { Spacing } from "@/src/theme/spacing";

type ToastType = "success" | "error" | "info";

interface ToastContextType {
    showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

const ICONS: Record<ToastType, keyof typeof Ionicons.glyphMap> = {
    success: "checkmark-circle",
    error: "alert-circle",
    info: "information-circle",
};

const COLORS: Record<ToastType, string> = {
    success: Colors.light.success,
    error: Colors.light.danger,
    info: Colors.light.primary,
};

// Snackbar-style feedback shown above the tab bar; it disappears by itself after a few seconds.
export function ToastProvider({ children }: { children: ReactNode }) {
    const [toast, setToast] = useState<{ id: number; message: string; type: ToastType } | null>(null);
    const opacity = useRef(new Animated.Value(0)).current;
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const showToast = useCallback((message: string, type: ToastType = "success") => {
        setToast({ id: Date.now(), message, type });
    }, []);

    useEffect(() => {
        if (!toast) return;
        opacity.setValue(0);
        Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => {
            Animated.timing(opacity, { toValue: 0, duration: 220, useNativeDriver: true })
                .start(() => setToast(null));
        }, toast.type === "error" ? 4000 : 2600);
        return () => {
            if (timer.current) clearTimeout(timer.current);
        };
    }, [toast, opacity]);

    const value = useMemo(() => ({ showToast }), [showToast]);

    return (
        <ToastContext.Provider value={value}>
            <View style={styles.root}>
                {children}
                {toast && (
                    <Animated.View
                        pointerEvents="none"
                        accessibilityLiveRegion="polite"
                        style={[styles.toast, { opacity, borderLeftColor: COLORS[toast.type] }]}
                    >
                        <Ionicons name={ICONS[toast.type]} size={20} color={COLORS[toast.type]} />
                        <Text style={styles.text}>{toast.message}</Text>
                    </Animated.View>
                )}
            </View>
        </ToastContext.Provider>
    );
}

export function useToast() {
    const context = useContext(ToastContext);
    if (!context) throw new Error("useToast must be used inside ToastProvider");
    return context;
}

const styles = StyleSheet.create({
    root: { flex: 1 },
    toast: {
        position: "absolute", left: Spacing.md, right: Spacing.md, bottom: 104,
        flexDirection: "row", alignItems: "center", gap: Spacing.sm,
        backgroundColor: Colors.light.text, borderRadius: Radius.md, borderLeftWidth: 4,
        paddingVertical: 14, paddingHorizontal: Spacing.md, ...Shadow.card,
    },
    text: { color: Colors.light.white, flex: 1, fontWeight: "600" },
});
