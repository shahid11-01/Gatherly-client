import { ReactNode } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useLanguage } from "@/src/context/LangaugeContext";
import { Colors } from "@/src/theme/colors";
import { Radius } from "@/src/theme/radius";
import { Spacing } from "@/src/theme/spacing";

interface ConfirmDialogProps {
    visible: boolean;
    title: string;
    message?: string;
    children?: ReactNode;
    confirmLabel: string;
    destructive?: boolean;
    //confirm button shows a spinner and both buttons are disabled
    busy?: boolean;
    confirmDisabled?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

//in-app confirmation dialog (unlike Alert.alert it can show details such as delete counts)
export default function ConfirmDialog({
    visible, title, message, children, confirmLabel, destructive = false, busy = false,
    confirmDisabled = false, onConfirm, onCancel,
}: ConfirmDialogProps) {
    const { t } = useLanguage();
    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={() => { if (!busy) onCancel(); }}>
            <Pressable style={styles.backdrop} onPress={() => { if (!busy) onCancel(); }}>
                <Pressable style={styles.card} onPress={() => undefined}>
                    <Text style={styles.title}>{title}</Text>
                    {message ? <Text style={styles.message}>{message}</Text> : null}
                    {children}
                    <View style={styles.actions}>
                        <TouchableOpacity style={[styles.button, styles.cancel]} onPress={onCancel} disabled={busy}
                            accessibilityRole="button">
                            <Text style={styles.cancelText}>{t.common.cancel}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[
                                styles.button,
                                destructive ? styles.destructive : styles.primary,
                                (busy || confirmDisabled) && styles.disabled,
                            ]}
                            onPress={onConfirm}
                            disabled={busy || confirmDisabled}
                            accessibilityRole="button"
                        >
                            {busy
                                ? <ActivityIndicator color={Colors.light.white} />
                                : <Text style={styles.confirmText}>{confirmLabel}</Text>}
                        </TouchableOpacity>
                    </View>
                </Pressable>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.55)", justifyContent: "center", padding: Spacing.lg },
    card: { backgroundColor: Colors.light.surface, borderRadius: Radius.xl, padding: Spacing.lg },
    title: { fontSize: 18, fontWeight: "800", color: Colors.light.text },
    message: { color: Colors.light.textBody, marginTop: Spacing.sm, lineHeight: 20 },
    actions: { flexDirection: "row", gap: Spacing.sm, marginTop: Spacing.lg },
    button: { flex: 1, minHeight: 48, borderRadius: Radius.md, justifyContent: "center", alignItems: "center" },
    cancel: { backgroundColor: Colors.light.surfaceMuted },
    cancelText: { color: Colors.light.textBody, fontWeight: "700" },
    primary: { backgroundColor: Colors.light.primary },
    destructive: { backgroundColor: Colors.light.danger },
    disabled: { opacity: 0.6 },
    confirmText: { color: Colors.light.white, fontWeight: "700" },
});
