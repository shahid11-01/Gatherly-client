import { Ionicons } from "@expo/vector-icons";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { describeError, isNotFound, logError } from "@/src/api/errors";
import AdminHeader from "@/src/components/admin/AdminHeader";
import Avatar from "@/src/components/admin/Avatar";
import DeletePreviewDialog from "@/src/components/admin/DeletePreviewDialog";
import TextField from "@/src/components/form/TextField";
import { StatusChip } from "@/src/components/ui/Chip";
import { FilterChipGroup } from "@/src/components/ui/FilterChip";
import ErrorState from "@/src/components/ui/ErrorState";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { useToast } from "@/src/components/ui/Toast";
import { PROVIDER_COLORS, ROLE_COLORS } from "@/src/constants/statusColors";
import { useAuth } from "@/src/context/AuthContext";
import { useLanguage } from "@/src/context/LangaugeContext";
import { useForbiddenRecovery } from "@/src/hooks/useForbiddenRecovery";
import { fmt } from "@/src/localization";
import * as adminService from "@/src/services/adminService";
import { Colors } from "@/src/theme/colors";
import { Radius } from "@/src/theme/radius";
import { Shadow } from "@/src/theme/shadow";
import { Spacing } from "@/src/theme/spacing";
import { AdminUserDetail, Role } from "@/src/types/admin";
import { AdminStackParamList } from "@/src/types/navigation";
import { emitDataChanged } from "@/src/utils/dataEvents";
import { formatDate } from "@/src/utils/date";

interface Form {
    userName: string;
    email: string;
    userPhone: string;
    role: Role;
}

type Errors = Partial<Record<keyof Form, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PROVIDER_NAME = { GOOGLE: "Google", KAKAO: "Kakao" } as const;

function toForm(u: AdminUserDetail): Form {
    return { userName: u.userName ?? "", email: u.email ?? "", userPhone: u.userPhone ?? "", role: u.role };
}

export default function AdminUserDetailScreen() {
    const navigation = useNavigation();
    const route = useRoute<RouteProp<AdminStackParamList, "AdminUserDetail">>();
    const { userId } = route.params;
    const { t, locale } = useLanguage();
    const { user: me, refreshUser } = useAuth();
    const { showToast } = useToast();
    const recoverForbidden = useForbiddenRecovery();

    const [user, setUser] = useState<AdminUserDetail | null>(null);
    const [loadError, setLoadError] = useState<unknown>(null);
    const [form, setForm] = useState<Form | null>(null);
    const [errors, setErrors] = useState<Errors>({});
    const [saving, setSaving] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const load = useCallback(async () => {
        try {
            setLoadError(null);
            const detail = await adminService.getUser(userId);
            setUser(detail);
            setForm(toForm(detail));
            setErrors({});
        } catch (e) {
            logError("adminUser", e);
            recoverForbidden(e);
            setLoadError(e);
        }
    }, [userId, recoverForbidden]);

    useEffect(() => { load(); }, [load]);

    const loadPreview = useCallback(() => adminService.getUserDeletePreview(userId), [userId]);

    if (!user || !form) {
        return (
            <SafeAreaView style={styles.container} edges={["top"]}>
                <AdminHeader title={t.adminUsers.detailTitle} back />
                {loadError ? (
                    <ErrorState
                        message={describeError(loadError, t, t.adminUsers.loadFailed)}
                        onRetry={isNotFound(loadError) ? undefined : load}
                        onBack={() => navigation.goBack()}
                    />
                ) : (
                    <View style={styles.scroll}>
                        <Skeleton height={180} radius={Radius.lg} style={{ marginBottom: Spacing.md }} />
                        <Skeleton height={320} radius={Radius.lg} />
                    </View>
                )}
            </SafeAreaView>
        );
    }

    const isSelf = me?.userId === user.userId;
    const emailLocked = isSelf || user.provider !== "LOCAL";
    const initial = toForm(user);
    const dirty = (Object.keys(initial) as (keyof Form)[]).some((k) => initial[k] !== form[k]);
    const provider = PROVIDER_COLORS[user.provider];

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
        const name = form.userName.trim();
        if (name.length < 2 || name.length > 100) next.userName = t.adminUsers.nameInvalid;
        if (!EMAIL_RE.test(form.email.trim()) || form.email.trim().length > 100) next.email = t.adminUsers.emailInvalid;
        if (form.userPhone.trim().length > 50) next.userPhone = fmt(t.support.tooLong, { max: 50 });
        return next;
    };

    const save = async () => {
        if (saving) return;
        const found = validate();
        setErrors(found);
        if (Object.keys(found).length > 0) return;
        try {
            setSaving(true);
            const updated = await adminService.updateUser(user.userId, {
                userName: form.userName.trim(),
                email: form.email.trim(),
                userPhone: form.userPhone.trim() || null,
                role: form.role,
            });
            setUser(updated);
            setForm(toForm(updated));
            //own name/phone changed: update the signed-in user shown in Settings
            if (me?.userId === updated.userId) refreshUser();
            emitDataChanged("users", "inquiries");
            showToast(t.adminUsers.saved);
        } catch (e) {
            logError("adminUpdateUser", e);
            recoverForbidden(e);
            showToast(describeError(e, t, t.adminUsers.saveFailed, { 409: t.adminUsers.updateConflict }), "error");
            if (isNotFound(e)) {
                emitDataChanged("users");
                navigation.goBack();
            }
        } finally {
            setSaving(false);
        }
    };

    const remove = async () => {
        try {
            setDeleting(true);
            await adminService.deleteUser(user.userId);
            setConfirmDelete(false);
            emitDataChanged("users", "events", "inquiries");
            showToast(t.adminUsers.deleted);
            navigation.goBack();
        } catch (e) {
            logError("adminDeleteUser", e);
            recoverForbidden(e);
            setConfirmDelete(false);
            showToast(describeError(e, t, t.adminUsers.deleteFailed, { 409: t.adminUsers.deleteConflict }), "error");
            if (isNotFound(e)) {
                emitDataChanged("users", "events", "inquiries");
                navigation.goBack();
            }
        } finally {
            setDeleting(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <AdminHeader title={t.adminUsers.detailTitle} back />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
                <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
                    {/* Profile */}
                    <View style={[styles.card, styles.profile]}>
                        <Avatar uri={user.profileImageUrl} size={76} />
                        <Text style={styles.name}>{user.userName}{isSelf ? ` (${t.common.you})` : ""}</Text>
                        <Text style={styles.email}>{user.email}</Text>
                        <View style={styles.chips}>
                            <StatusChip label={user.role === "ADMIN" ? t.adminUsers.roleAdmin : t.adminUsers.roleUser}
                                {...ROLE_COLORS[user.role]} />
                            <StatusChip
                                label={user.provider === "LOCAL" ? t.admin.local : PROVIDER_NAME[user.provider]}
                                {...provider}
                            />
                        </View>
                        <Text style={styles.meta}>
                            {fmt(t.adminUsers.memberSince, { date: user.createdAt ? formatDate(user.createdAt, locale) : "—" })}
                        </Text>
                        <View style={styles.stats}>
                            <Stat value={user.hostedEvents} label={t.adminUsers.hostedEvents} />
                            <Stat value={user.participations} label={t.adminUsers.participations} />
                            <Stat value={user.inquiries} label={t.adminUsers.inquiries} />
                        </View>
                    </View>

                    {/* Edit */}
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>{t.adminUsers.editSection}</Text>
                        <TextField label={t.adminUsers.name} value={form.userName} maxLength={100}
                            onChangeText={(userName) => set({ userName })} error={errors.userName} autoCapitalize="words" />
                        <TextField label={t.adminUsers.email} value={form.email} maxLength={100}
                            onChangeText={(email) => set({ email })} error={errors.email}
                            editable={!emailLocked} keyboardType="email-address" autoCapitalize="none"
                            hint={isSelf ? t.adminUsers.selfLocked : user.provider !== "LOCAL"
                                ? fmt(t.adminUsers.socialEmailLocked, { provider: PROVIDER_NAME[user.provider] })
                                : null} />
                        <TextField label={t.adminUsers.phone} value={form.userPhone} maxLength={50}
                            placeholder={t.adminUsers.phonePlaceholder}
                            onChangeText={(userPhone) => set({ userPhone })} error={errors.userPhone} keyboardType="phone-pad" />

                        <Text style={styles.label}>{t.adminUsers.role}</Text>
                        {isSelf ? (
                            <Text style={styles.hint}>{t.adminUsers.selfLocked}</Text>
                        ) : (
                            <FilterChipGroup value={form.role} onChange={(role) => set({ role })} options={[
                                { value: "USER", label: t.adminUsers.roleUser },
                                { value: "ADMIN", label: t.adminUsers.roleAdmin },
                            ]} />
                        )}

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
                        <Text style={[styles.cardTitle, { color: Colors.light.danger }]}>{t.adminUsers.dangerZone}</Text>
                        <Text style={styles.hint}>{isSelf ? t.adminUsers.deleteSelfBlocked : t.adminUsers.deleteHint}</Text>
                        <TouchableOpacity
                            style={[styles.deleteBtn, isSelf && styles.btnDisabled]}
                            onPress={() => setConfirmDelete(true)}
                            disabled={isSelf}
                            accessibilityRole="button"
                        >
                            <Ionicons name="trash-outline" size={18} color={Colors.light.white} />
                            <Text style={styles.primaryText}>{t.adminUsers.deleteUser}</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

            <DeletePreviewDialog
                visible={confirmDelete}
                title={fmt(t.adminUsers.deleteTitle, { name: user.userName })}
                loadPreview={loadPreview}
                busy={deleting}
                onConfirm={remove}
                onCancel={() => setConfirmDelete(false)}
            />
        </SafeAreaView>
    );
}

function Stat({ value, label }: { value: number; label: string }) {
    return (
        <View style={styles.stat}>
            <Text style={styles.statNum}>{value}</Text>
            <Text style={styles.statLabel}>{label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background },
    scroll: { padding: Spacing.lg, paddingTop: Spacing.sm, paddingBottom: Spacing.xxl },
    card: {
        backgroundColor: Colors.light.surface, borderRadius: Radius.lg, padding: Spacing.md,
        marginBottom: Spacing.md, ...Shadow.card, shadowOpacity: 0.05, elevation: 2,
    },
    profile: { alignItems: "center", paddingVertical: Spacing.lg },
    name: { fontSize: 20, fontWeight: "800", color: Colors.light.text, marginTop: Spacing.sm, textAlign: "center" },
    email: { color: Colors.light.textSecondary, marginTop: 2 },
    chips: { flexDirection: "row", gap: Spacing.sm, marginTop: Spacing.sm },
    meta: { color: Colors.light.muted, fontSize: 12, marginTop: Spacing.sm },
    stats: { flexDirection: "row", gap: Spacing.sm, marginTop: Spacing.md, alignSelf: "stretch" },
    stat: { flex: 1, alignItems: "center", backgroundColor: Colors.light.background, borderRadius: Radius.md, paddingVertical: 12 },
    statNum: { fontSize: 20, fontWeight: "800", color: Colors.light.primary },
    statLabel: { color: Colors.light.textSecondary, fontSize: 12, marginTop: 2 },
    cardTitle: { fontSize: 16, fontWeight: "700", color: Colors.light.text },
    label: { fontWeight: "700", color: Colors.light.text, marginTop: Spacing.md, marginBottom: 6 },
    hint: { color: Colors.light.textSecondary, fontSize: 13, marginTop: 4, lineHeight: 18 },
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
