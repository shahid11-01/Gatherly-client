import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { describeError, logError } from "@/src/api/errors";
import ConfirmDialog from "@/src/components/ui/ConfirmDialog";
import { useLanguage } from "@/src/context/LangaugeContext";
import { fmt } from "@/src/localization";
import { Colors } from "@/src/theme/colors";
import { Radius } from "@/src/theme/radius";
import { Spacing } from "@/src/theme/spacing";
import { DeletePreview } from "@/src/types/admin";

interface DeletePreviewDialogProps {
    visible: boolean;
    title: string;
    //GET .../delete-preview
    loadPreview: () => Promise<DeletePreview>;
    busy: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

//asks the backend what else will be removed and lists it before the admin confirms
export default function DeletePreviewDialog({ visible, title, loadPreview, busy, onConfirm, onCancel }: DeletePreviewDialogProps) {
    const { t } = useLanguage();
    const [preview, setPreview] = useState<DeletePreview | null>(null);
    const [error, setError] = useState<unknown>(null);

    useEffect(() => {
        if (!visible) return;
        let active = true;
        setPreview(null);
        setError(null);
        loadPreview()
            .then((p) => { if (active) setPreview(p); })
            .catch((e) => {
                logError("deletePreview", e);
                if (active) setError(e);
            });
        return () => { active = false; };
    }, [visible, loadPreview]);

    const lines: { icon: keyof typeof Ionicons.glyphMap; text: string }[] = [];
    if (preview) {
        if (preview.target === "USER" && preview.events > 0) {
            lines.push({ icon: "calendar-outline", text: fmt(t.deletePreview.events, { count: preview.events }) });
        }
        if (preview.images > 0) lines.push({ icon: "images-outline", text: fmt(t.deletePreview.images, { count: preview.images }) });
        if (preview.profileImage) lines.push({ icon: "person-circle-outline", text: t.deletePreview.profileImage });
        if (preview.participants > 0) {
            lines.push({ icon: "people-outline", text: fmt(t.deletePreview.participants, { count: preview.participants }) });
        }
        if (preview.inquiries > 0) {
            lines.push({ icon: "chatbubbles-outline", text: fmt(t.deletePreview.inquiries, { count: preview.inquiries }) });
        }
    }

    return (
        <ConfirmDialog
            visible={visible}
            title={title}
            message={t.deletePreview.intro}
            confirmLabel={t.deletePreview.confirm}
            destructive
            busy={busy}
            confirmDisabled={!preview}
            onConfirm={onConfirm}
            onCancel={onCancel}
        >
            <View style={styles.box}>
                {!preview && !error ? (
                    <View style={styles.row}>
                        <ActivityIndicator color={Colors.light.primary} />
                        <Text style={styles.muted}>{t.deletePreview.loading}</Text>
                    </View>
                ) : error ? (
                    <Text style={styles.error}>{describeError(error, t, t.deletePreview.loadFailed)}</Text>
                ) : (
                    <>
                        {lines.length === 0 ? <Text style={styles.muted}>{t.deletePreview.nothingElse}</Text> : null}
                        {lines.map((line) => (
                            <View key={line.text} style={styles.row}>
                                <Ionicons name={line.icon} size={18} color={Colors.light.danger} />
                                <Text style={styles.line}>{line.text}</Text>
                            </View>
                        ))}
                        {preview && preview.detachedInquiries > 0 ? (
                            <View style={styles.row}>
                                <Ionicons name="link-outline" size={18} color={Colors.light.textSecondary} />
                                <Text style={styles.muted}>
                                    {fmt(t.deletePreview.detachedInquiries, { count: preview.detachedInquiries })}
                                </Text>
                            </View>
                        ) : null}
                    </>
                )}
            </View>
        </ConfirmDialog>
    );
}

const styles = StyleSheet.create({
    box: {
        marginTop: Spacing.md, padding: Spacing.md, borderRadius: Radius.md, gap: Spacing.sm,
        backgroundColor: Colors.light.dangerSoft, borderWidth: 1, borderColor: Colors.light.dangerBorder,
    },
    row: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
    line: { color: Colors.light.text, fontWeight: "600", flex: 1 },
    muted: { color: Colors.light.textSecondary, flex: 1 },
    error: { color: Colors.light.danger },
});
