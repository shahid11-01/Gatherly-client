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
import TextField from "@/src/components/form/TextField";
import { StatusChip } from "@/src/components/ui/Chip";
import { FilterChipGroup } from "@/src/components/ui/FilterChip";
import ConfirmDialog from "@/src/components/ui/ConfirmDialog";
import ErrorState from "@/src/components/ui/ErrorState";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { useToast } from "@/src/components/ui/Toast";
import { INQUIRY_STATUS_COLORS } from "@/src/constants/statusColors";
import { useLanguage } from "@/src/context/LangaugeContext";
import { useForbiddenRecovery } from "@/src/hooks/useForbiddenRecovery";
import { fmt } from "@/src/localization";
import * as adminService from "@/src/services/adminService";
import { Colors } from "@/src/theme/colors";
import { Radius } from "@/src/theme/radius";
import { Shadow } from "@/src/theme/shadow";
import { Spacing } from "@/src/theme/spacing";
import { Inquiry, INQUIRY_MESSAGE_MAX, INQUIRY_STATUSES, InquiryStatus } from "@/src/types/inquiry";
import { AdminStackNavigation, AdminStackParamList } from "@/src/types/navigation";
import { emitDataChanged } from "@/src/utils/dataEvents";
import { formatDateTime } from "@/src/utils/date";

export default function AdminInquiryDetailScreen() {
    const navigation = useNavigation<AdminStackNavigation>();
    const route = useRoute<RouteProp<AdminStackParamList, "AdminInquiryDetail">>();
    const { inquiryId } = route.params;
    const { t, locale } = useLanguage();
    const { showToast } = useToast();
    const recoverForbidden = useForbiddenRecovery();

    const [inquiry, setInquiry] = useState<Inquiry | null>(null);
    const [loadError, setLoadError] = useState<unknown>(null);
    const [reply, setReply] = useState("");
    const [replyStatus, setReplyStatus] = useState<InquiryStatus>("RESOLVED");
    const [replyError, setReplyError] = useState<string | null>(null);
    const [sending, setSending] = useState(false);
    const [statusBusy, setStatusBusy] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const apply = (next: Inquiry) => {
        setInquiry(next);
        setReply(next.adminReply ?? "");
    };

    const load = useCallback(async () => {
        try {
            setLoadError(null);
            const detail = await adminService.getInquiry(inquiryId);
            setInquiry(detail);
            setReply(detail.adminReply ?? "");
        } catch (e) {
            logError("adminInquiry", e);
            recoverForbidden(e);
            setLoadError(e);
        }
    }, [inquiryId, recoverForbidden]);

    useEffect(() => { load(); }, [load]);

    //the inquiry is gone (deleted elsewhere): refresh lists and leave
    const handleGone = (e: unknown) => {
        if (isNotFound(e)) {
            emitDataChanged("inquiries");
            navigation.goBack();
        }
    };

    if (!inquiry) {
        return (
            <SafeAreaView style={styles.container} edges={["top"]}>
                <AdminHeader title={t.adminInquiries.detailTitle} back />
                {loadError ? (
                    <ErrorState
                        message={describeError(loadError, t, t.adminInquiries.loadFailed)}
                        onRetry={isNotFound(loadError) ? undefined : load}
                        onBack={() => navigation.goBack()}
                    />
                ) : (
                    <View style={styles.scroll}>
                        <Skeleton height={160} radius={Radius.lg} style={{ marginBottom: Spacing.md }} />
                        <Skeleton height={260} radius={Radius.lg} />
                    </View>
                )}
            </SafeAreaView>
        );
    }

    const changeStatus = async (status: InquiryStatus) => {
        if (status === inquiry.status || statusBusy) return;
        try {
            setStatusBusy(true);
            apply(await adminService.changeInquiryStatus(inquiry.inquiryId, status));
            emitDataChanged("inquiries");
            showToast(t.adminInquiries.statusChanged);
        } catch (e) {
            logError("adminInquiryStatus", e);
            recoverForbidden(e);
            showToast(describeError(e, t, t.adminInquiries.statusFailed), "error");
            handleGone(e);
        } finally {
            setStatusBusy(false);
        }
    };

    const sendReply = async () => {
        if (sending) return;
        const text = reply.trim();
        if (!text || text.length > INQUIRY_MESSAGE_MAX) {
            setReplyError(t.adminInquiries.replyRequired);
            return;
        }
        try {
            setSending(true);
            apply(await adminService.replyInquiry(inquiry.inquiryId, text, replyStatus));
            emitDataChanged("inquiries");
            showToast(t.adminInquiries.replySent);
        } catch (e) {
            logError("adminInquiryReply", e);
            recoverForbidden(e);
            showToast(describeError(e, t, t.adminInquiries.replyFailed), "error");
            handleGone(e);
        } finally {
            setSending(false);
        }
    };

    const remove = async () => {
        try {
            setDeleting(true);
            await adminService.deleteInquiry(inquiry.inquiryId);
            setConfirmDelete(false);
            emitDataChanged("inquiries");
            showToast(t.adminInquiries.deleted);
            navigation.goBack();
        } catch (e) {
            logError("adminInquiryDelete", e);
            recoverForbidden(e);
            setConfirmDelete(false);
            showToast(describeError(e, t, t.adminInquiries.deleteFailed), "error");
            handleGone(e);
        } finally {
            setDeleting(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <AdminHeader
                title={t.adminInquiries.detailTitle}
                back
                right={(
                    <TouchableOpacity style={styles.trash} onPress={() => setConfirmDelete(true)}
                        accessibilityRole="button" accessibilityLabel={t.adminInquiries.deleteInquiry}>
                        <Ionicons name="trash-outline" size={20} color={Colors.light.danger} />
                    </TouchableOpacity>
                )}
            />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
                <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
                    {/* Subject + meta */}
                    <View style={styles.card}>
                        <View style={styles.chips}>
                            <StatusChip label={t.inquiry.status[inquiry.status]} {...INQUIRY_STATUS_COLORS[inquiry.status]} />
                            <StatusChip label={t.inquiry.category[inquiry.category]}
                                color={Colors.light.textBody} background={Colors.light.surfaceMuted} />
                        </View>
                        <Text style={styles.subject}>{inquiry.subject}</Text>
                        <Text style={styles.meta}>{fmt(t.inquiry.sentOn, { date: formatDateTime(inquiry.createdAt, locale) })}</Text>

                        <Text style={styles.label}>{t.adminInquiries.from}</Text>
                        <TouchableOpacity style={styles.linkRow}
                            onPress={() => navigation.navigate("AdminUserDetail", { userId: inquiry.userId })}
                            accessibilityRole="button">
                            <Avatar uri={inquiry.userProfileImageUrl} size={40} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.linkTitle}>{inquiry.userName}</Text>
                                <Text style={styles.small}>{inquiry.userEmail}</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={18} color={Colors.light.muted} />
                        </TouchableOpacity>

                        {inquiry.eventId != null || inquiry.eventTitle ? (
                            <>
                                <Text style={styles.label}>{t.inquiry.relatedEvent}</Text>
                                <TouchableOpacity
                                    style={styles.linkRow}
                                    disabled={inquiry.eventId == null}
                                    onPress={() => inquiry.eventId != null
                                        && navigation.navigate("AdminEventDetail", { eventId: inquiry.eventId })}
                                    accessibilityRole="button"
                                >
                                    <Ionicons name={inquiry.eventDeleted ? "calendar-clear-outline" : "calendar-outline"}
                                        size={22} color={inquiry.eventDeleted ? Colors.light.muted : Colors.light.primary} />
                                    <Text style={[styles.linkTitle, { flex: 1 }, inquiry.eventDeleted && styles.deleted]}>
                                        {inquiry.eventDeleted
                                            ? fmt(t.inquiry.eventDeleted, { title: inquiry.eventTitle ?? "" })
                                            : inquiry.eventTitle}
                                    </Text>
                                    {inquiry.eventId != null && <Ionicons name="chevron-forward" size={18} color={Colors.light.muted} />}
                                </TouchableOpacity>
                            </>
                        ) : null}
                    </View>

                    {/* Message */}
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>{t.adminInquiries.message}</Text>
                        <Text style={styles.body} selectable>{inquiry.message}</Text>
                    </View>

                    {/* Status */}
                    <View style={styles.card}>
                        <View style={styles.titleRow}>
                            <Text style={styles.cardTitle}>{t.adminInquiries.status}</Text>
                            {statusBusy && <ActivityIndicator color={Colors.light.primary} />}
                        </View>
                        <FilterChipGroup value={inquiry.status} onChange={changeStatus}
                            options={INQUIRY_STATUSES.map((s) => ({ value: s, label: t.inquiry.status[s] }))} />
                    </View>

                    {/* Reply */}
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>{t.adminInquiries.reply}</Text>
                        {inquiry.repliedAt ? (
                            <Text style={styles.meta}>{fmt(t.inquiry.repliedOn, { date: formatDateTime(inquiry.repliedAt, locale) })}</Text>
                        ) : null}
                        <TextField
                            label={t.adminInquiries.reply}
                            value={reply}
                            onChangeText={(text) => { setReply(text); setReplyError(null); }}
                            placeholder={t.adminInquiries.replyPlaceholder}
                            multiline
                            maxLength={INQUIRY_MESSAGE_MAX}
                            error={replyError}
                        />
                        <Text style={styles.label}>{t.adminInquiries.replyStatus}</Text>
                        <FilterChipGroup value={replyStatus} onChange={setReplyStatus}
                            options={INQUIRY_STATUSES.map((s) => ({ value: s, label: t.inquiry.status[s] }))} />
                        <TouchableOpacity style={[styles.primaryBtn, sending && styles.btnDisabled]} onPress={sendReply}
                            disabled={sending} accessibilityRole="button">
                            {sending ? <ActivityIndicator color={Colors.light.white} /> : (
                                <>
                                    <Ionicons name="send" size={16} color={Colors.light.white} />
                                    <Text style={styles.primaryText}>
                                        {inquiry.adminReply ? t.adminInquiries.updateReply : t.adminInquiries.sendReply}
                                    </Text>
                                </>
                            )}
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

            <ConfirmDialog
                visible={confirmDelete}
                title={t.adminInquiries.deleteTitle}
                message={t.adminInquiries.deleteMessage}
                confirmLabel={t.common.delete}
                destructive
                busy={deleting}
                onConfirm={remove}
                onCancel={() => setConfirmDelete(false)}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background },
    scroll: { padding: Spacing.lg, paddingTop: Spacing.sm, paddingBottom: Spacing.xxl },
    trash: {
        width: 44, height: 44, borderRadius: 22, justifyContent: "center", alignItems: "center",
        backgroundColor: Colors.light.dangerSoft,
    },
    card: {
        backgroundColor: Colors.light.surface, borderRadius: Radius.lg, padding: Spacing.md,
        marginBottom: Spacing.md, ...Shadow.card, shadowOpacity: 0.05, elevation: 2,
    },
    chips: { flexDirection: "row", gap: Spacing.sm },
    subject: { fontSize: 20, fontWeight: "800", color: Colors.light.text, marginTop: Spacing.sm },
    meta: { color: Colors.light.textSecondary, fontSize: 12, marginTop: 4 },
    label: { fontWeight: "700", color: Colors.light.text, marginTop: Spacing.md, marginBottom: 6 },
    linkRow: {
        flexDirection: "row", alignItems: "center", gap: Spacing.sm, padding: 12, minHeight: 56,
        borderRadius: Radius.md, backgroundColor: Colors.light.background,
    },
    linkTitle: { fontWeight: "700", color: Colors.light.text },
    deleted: { color: Colors.light.textSecondary, fontStyle: "italic" },
    small: { color: Colors.light.textSecondary, fontSize: 12 },
    titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: Spacing.sm },
    cardTitle: { fontSize: 16, fontWeight: "700", color: Colors.light.text },
    body: { color: Colors.light.textBody, lineHeight: 22, marginTop: Spacing.sm },
    primaryBtn: {
        flexDirection: "row", gap: Spacing.sm, backgroundColor: Colors.light.primary, borderRadius: Radius.md,
        minHeight: 50, justifyContent: "center", alignItems: "center", marginTop: Spacing.lg,
    },
    primaryText: { color: Colors.light.white, fontWeight: "700", fontSize: 15 },
    btnDisabled: { opacity: 0.5 },
});
