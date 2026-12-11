import { Ionicons } from "@expo/vector-icons";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { describeError, isNotFound, logError } from "@/src/api/errors";
import AdminHeader from "@/src/components/admin/AdminHeader";
import DeletePreviewDialog from "@/src/components/admin/DeletePreviewDialog";
import DateTimeField from "@/src/components/form/DateTimeField";
import TextField from "@/src/components/form/TextField";
import { StatusChip } from "@/src/components/ui/Chip";
import { FilterChipGroup } from "@/src/components/ui/FilterChip";
import ErrorState from "@/src/components/ui/ErrorState";
import RemoteImage from "@/src/components/ui/RemoteImage";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { useToast } from "@/src/components/ui/Toast";
import { EVENT_CATEGORIES } from "@/src/constants/categories";
import { EVENT_STATUS_COLORS } from "@/src/constants/statusColors";
import { useLanguage } from "@/src/context/LangaugeContext";
import { useForbiddenRecovery } from "@/src/hooks/useForbiddenRecovery";
import { fmt } from "@/src/localization";
import * as adminService from "@/src/services/adminService";
import { Colors } from "@/src/theme/colors";
import { Radius } from "@/src/theme/radius";
import { Shadow } from "@/src/theme/shadow";
import { Spacing } from "@/src/theme/spacing";
import { AdminEvent } from "@/src/types/admin";
import { EventCategory } from "@/src/types/event";
import { AdminStackNavigation, AdminStackParamList } from "@/src/types/navigation";
import { emitDataChanged } from "@/src/utils/dataEvents";
import { formatDateTime, toLocalDateTimeString } from "@/src/utils/date";

interface Form {
    title: string;
    description: string;
    category: EventCategory;
    startDate: Date;
    endDate: Date;
    capacity: string;
}

type Errors = Partial<Record<keyof Form, string>>;

function toForm(e: AdminEvent): Form {
    return {
        title: e.title ?? "",
        description: e.description ?? "",
        category: e.category,
        startDate: new Date(e.startDate),
        endDate: new Date(e.endDate),
        capacity: String(e.maxParticipants),
    };
}

function sameForm(a: Form, b: Form): boolean {
    return a.title === b.title && a.description === b.description && a.category === b.category
        && a.startDate.getTime() === b.startDate.getTime() && a.endDate.getTime() === b.endDate.getTime()
        && a.capacity === b.capacity;
}

export default function AdminEventDetailScreen() {
    const navigation = useNavigation<AdminStackNavigation>();
    const route = useRoute<RouteProp<AdminStackParamList, "AdminEventDetail">>();
    const { eventId } = route.params;
    const { t, locale } = useLanguage();
    const { showToast } = useToast();
    const recoverForbidden = useForbiddenRecovery();

    const [event, setEvent] = useState<AdminEvent | null>(null);
    const [loadError, setLoadError] = useState<unknown>(null);
    const [form, setForm] = useState<Form | null>(null);
    const [errors, setErrors] = useState<Errors>({});
    const [saving, setSaving] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const load = useCallback(async () => {
        try {
            setLoadError(null);
            const detail = await adminService.getEvent(eventId);
            setEvent(detail);
            setForm(toForm(detail));
            setErrors({});
        } catch (e) {
            logError("adminEvent", e);
            recoverForbidden(e);
            setLoadError(e);
        }
    }, [eventId, recoverForbidden]);

    useEffect(() => { load(); }, [load]);

    const loadPreview = useCallback(() => adminService.getEventDeletePreview(eventId), [eventId]);

    if (!event || !form) {
        return (
            <SafeAreaView style={styles.container} edges={["top"]}>
                <AdminHeader title={t.adminEvents.detailTitle} back />
                {loadError ? (
                    <ErrorState
                        message={describeError(loadError, t, t.adminEvents.loadFailed)}
                        onRetry={isNotFound(loadError) ? undefined : load}
                        onBack={() => navigation.goBack()}
                    />
                ) : (
                    <View style={styles.scroll}>
                        <Skeleton height={200} radius={Radius.lg} style={{ marginBottom: Spacing.md }} />
                        <Skeleton height={120} radius={Radius.lg} style={{ marginBottom: Spacing.md }} />
                        <Skeleton height={300} radius={Radius.lg} />
                    </View>
                )}
            </SafeAreaView>
        );
    }

    const dirty = !sameForm(toForm(event), form);

    const set = (patch: Partial<Form>) => {
        setForm((f) => (f ? { ...f, ...patch } : f));
        setErrors((e) => {
            const next = { ...e };
            (Object.keys(patch) as (keyof Form)[]).forEach((k) => delete next[k]);
            return next;
        });
    };

    const validate = (): Errors => {
        const next: Errors = {};
        if (!form.title.trim() || form.title.trim().length > 100) next.title = t.adminEvents.titleRequired;
        if (!form.description.trim()) next.description = t.adminEvents.descriptionRequired;
        if (form.description.length > 5000) next.description = fmt(t.support.tooLong, { max: 5000 });
        if (form.endDate < form.startDate) next.endDate = t.eventForm.endBeforeStart;
        const capacity = Number(form.capacity);
        if (!/^\d+$/.test(form.capacity.trim()) || capacity < 1 || capacity > 10000) {
            next.capacity = t.adminEvents.capacityInvalid;
        } else if (capacity < event.approvedCount) {
            next.capacity = fmt(t.adminEvents.capacityBelowApproved, { count: event.approvedCount });
        }
        return next;
    };

    const save = async () => {
        if (saving) return;
        const found = validate();
        setErrors(found);
        if (Object.keys(found).length > 0) return;
        try {
            setSaving(true);
            const updated = await adminService.updateEvent(event.eventId, {
                title: form.title.trim(),
                description: form.description.trim(),
                category: form.category,
                startDate: toLocalDateTimeString(form.startDate),
                endDate: toLocalDateTimeString(form.endDate),
                maxParticipants: Number(form.capacity),
            });
            setEvent(updated);
            setForm(toForm(updated));
            emitDataChanged("events", "inquiries");
            showToast(t.adminEvents.saved);
        } catch (e) {
            logError("adminUpdateEvent", e);
            recoverForbidden(e);
            showToast(describeError(e, t, t.adminEvents.saveFailed, {
                409: fmt(t.adminEvents.capacityBelowApproved, { count: event.approvedCount }),
            }), "error");
            if (isNotFound(e)) {
                emitDataChanged("events");
                navigation.goBack();
            }
        } finally {
            setSaving(false);
        }
    };

    const remove = async () => {
        try {
            setDeleting(true);
            await adminService.deleteEvent(event.eventId);
            setConfirmDelete(false);
            emitDataChanged("events", "users", "inquiries");
            showToast(t.adminEvents.deleted);
            navigation.goBack();
        } catch (e) {
            logError("adminDeleteEvent", e);
            recoverForbidden(e);
            setConfirmDelete(false);
            showToast(describeError(e, t, t.adminEvents.deleteFailed), "error");
            if (isNotFound(e)) {
                emitDataChanged("events", "users", "inquiries");
                navigation.goBack();
            }
        } finally {
            setDeleting(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <AdminHeader title={t.adminEvents.detailTitle} back />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
                <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
                    {/* Photos */}
                    {(event.images ?? []).length > 0 ? (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photos}>
                            {(event.images ?? []).map((img) => (
                                <RemoteImage key={img.id} uri={img.displayUrl || img.url} style={styles.photo} fallbackStyle={styles.photoFallback}
                                    fallback={<Ionicons name="image-outline" size={28} color={Colors.light.muted} />} />
                            ))}
                        </ScrollView>
                    ) : (
                        <View style={[styles.photo, styles.photoFallback, styles.noPhoto]}>
                            <Ionicons name="image-outline" size={28} color={Colors.light.muted} />
                            <Text style={styles.hint}>{t.adminEvents.noPhotos}</Text>
                        </View>
                    )}

                    {/* Summary */}
                    <View style={styles.card}>
                        <View style={styles.titleRow}>
                            <Text style={styles.title}>{event.title}</Text>
                            <StatusChip label={t.adminEvents.status[event.status]} {...EVENT_STATUS_COLORS[event.status]} />
                        </View>
                        <Text style={styles.meta}>
                            {t.categories[event.category]} · {formatDateTime(event.startDate, locale)}
                        </Text>

                        <TouchableOpacity
                            style={styles.hostRow}
                            disabled={event.hostId == null}
                            onPress={() => event.hostId != null && navigation.navigate("AdminUserDetail", { userId: event.hostId })}
                            accessibilityRole="button"
                        >
                            <Ionicons name="person-circle-outline" size={28} color={Colors.light.primary} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.small}>{t.adminEvents.host}</Text>
                                <Text style={styles.hostName}>{event.hostName ?? "—"}</Text>
                                <Text style={styles.small}>{event.hostEmail ?? ""}</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={18} color={Colors.light.muted} />
                        </TouchableOpacity>

                        <View style={styles.stats}>
                            <Stat value={event.approvedCount} label={t.adminEvents.approved} color={Colors.light.success} />
                            <Stat value={event.pendingCount} label={t.adminEvents.pending} color={Colors.light.warning} />
                            <Stat value={event.rejectedCount} label={t.adminEvents.rejected} color={Colors.light.danger} />
                            <Stat value={(event.images ?? []).length} label={t.adminEvents.photos} color={Colors.light.primary} />
                        </View>
                    </View>

                    {/* Edit */}
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>{t.adminEvents.editSection}</Text>
                        <TextField label={t.adminEvents.titleLabel} value={form.title} maxLength={100}
                            onChangeText={(title) => set({ title })} error={errors.title} />
                        <TextField label={t.adminEvents.description} value={form.description} maxLength={5000} multiline
                            onChangeText={(description) => set({ description })} error={errors.description} />

                        <Text style={styles.label}>{t.adminEvents.category}</Text>
                        <FilterChipGroup value={form.category} onChange={(category) => set({ category })}
                            options={EVENT_CATEGORIES.map((c) => ({ value: c, label: t.categories[c] }))} />

                        <Text style={styles.label}>{t.adminEvents.start}</Text>
                        <DateTimeField value={form.startDate} onChange={(startDate) => set({ startDate })} />
                        <Text style={styles.label}>{t.adminEvents.end}</Text>
                        <DateTimeField value={form.endDate} onChange={(endDate) => set({ endDate })} />
                        {errors.endDate ? <Text style={styles.error}>{errors.endDate}</Text> : null}

                        <TextField label={t.adminEvents.capacity} value={form.capacity} keyboardType="number-pad"
                            onChangeText={(capacity) => set({ capacity: capacity.replace(/[^0-9]/g, "") })}
                            error={errors.capacity} />

                        <TouchableOpacity
                            style={[styles.primaryBtn, (!dirty || saving) && styles.btnDisabled]}
                            onPress={save}
                            disabled={!dirty || saving}
                            accessibilityRole="button"
                        >
                            {saving ? <ActivityIndicator color={Colors.light.white} />
                                : <Text style={styles.primaryText}>{t.common.saveChanges}</Text>}
                        </TouchableOpacity>
                    </View>

                    {/* Delete */}
                    <View style={[styles.card, styles.danger]}>
                        <Text style={[styles.cardTitle, { color: Colors.light.danger }]}>{t.adminEvents.dangerZone}</Text>
                        <Text style={styles.hint}>{t.adminEvents.deleteHint}</Text>
                        <TouchableOpacity style={styles.deleteBtn} onPress={() => setConfirmDelete(true)} accessibilityRole="button">
                            <Ionicons name="trash-outline" size={18} color={Colors.light.white} />
                            <Text style={styles.primaryText}>{t.adminEvents.deleteEvent}</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

            <DeletePreviewDialog
                visible={confirmDelete}
                title={fmt(t.adminEvents.deleteTitle, { name: event.title })}
                loadPreview={loadPreview}
                busy={deleting}
                onConfirm={remove}
                onCancel={() => setConfirmDelete(false)}
            />
        </SafeAreaView>
    );
}

function Stat({ value, label, color }: { value: number; label: string; color: string }) {
    return (
        <View style={styles.stat}>
            <Text style={[styles.statNum, { color }]}>{value}</Text>
            <Text style={styles.statLabel} numberOfLines={1}>{label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background },
    scroll: { padding: Spacing.lg, paddingTop: Spacing.sm, paddingBottom: Spacing.xxl },
    photos: { gap: Spacing.sm, marginBottom: Spacing.md },
    photo: { width: 260, height: 170, borderRadius: Radius.lg },
    photoFallback: { backgroundColor: Colors.light.surfaceMuted, justifyContent: "center", alignItems: "center" },
    noPhoto: { width: "100%", height: 120, marginBottom: Spacing.md, gap: 4 },
    card: {
        backgroundColor: Colors.light.surface, borderRadius: Radius.lg, padding: Spacing.md,
        marginBottom: Spacing.md, ...Shadow.card, shadowOpacity: 0.05, elevation: 2,
    },
    titleRow: { flexDirection: "row", alignItems: "flex-start", gap: Spacing.sm },
    title: { flex: 1, fontSize: 20, fontWeight: "800", color: Colors.light.text },
    meta: { color: Colors.light.textSecondary, marginTop: 4 },
    hostRow: {
        flexDirection: "row", alignItems: "center", gap: Spacing.sm, marginTop: Spacing.md,
        padding: 12, borderRadius: Radius.md, backgroundColor: Colors.light.background, minHeight: 56,
    },
    hostName: { fontWeight: "700", color: Colors.light.text },
    small: { color: Colors.light.textSecondary, fontSize: 12 },
    stats: { flexDirection: "row", gap: Spacing.sm, marginTop: Spacing.md },
    stat: { flex: 1, alignItems: "center", backgroundColor: Colors.light.background, borderRadius: Radius.md, paddingVertical: 10 },
    statNum: { fontSize: 18, fontWeight: "800" },
    statLabel: { color: Colors.light.textSecondary, fontSize: 11, marginTop: 2 },
    cardTitle: { fontSize: 16, fontWeight: "700", color: Colors.light.text },
    label: { fontWeight: "700", color: Colors.light.text, marginTop: Spacing.md, marginBottom: 6 },
    hint: { color: Colors.light.textSecondary, fontSize: 13, marginTop: 4, lineHeight: 18 },
    error: { color: Colors.light.danger, fontSize: 12, marginTop: 4 },
    primaryBtn: {
        backgroundColor: Colors.light.primary, borderRadius: Radius.md, minHeight: 50,
        justifyContent: "center", alignItems: "center", marginTop: Spacing.lg,
    },
    primaryText: { color: Colors.light.white, fontWeight: "700", fontSize: 15 },
    btnDisabled: { opacity: 0.45 },
    danger: { borderWidth: 1, borderColor: Colors.light.dangerBorder },
    deleteBtn: {
        flexDirection: "row", gap: Spacing.sm, backgroundColor: Colors.light.danger, borderRadius: Radius.md,
        minHeight: 50, justifyContent: "center", alignItems: "center", marginTop: Spacing.md,
    },
});
