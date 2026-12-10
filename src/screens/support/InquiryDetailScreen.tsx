import { Ionicons } from "@expo/vector-icons";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { describeError, isNotFound, logError } from "@/src/api/errors";
import AdminHeader from "@/src/components/admin/AdminHeader";
import { StatusChip } from "@/src/components/ui/Chip";
import ConfirmDialog from "@/src/components/ui/ConfirmDialog";
import ErrorState from "@/src/components/ui/ErrorState";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { useToast } from "@/src/components/ui/Toast";
import { INQUIRY_STATUS_COLORS } from "@/src/constants/statusColors";
import { useLanguage } from "@/src/context/LangaugeContext";
import { fmt } from "@/src/localization";
import * as inquiryService from "@/src/services/inquiryService";
import { Colors } from "@/src/theme/colors";
import { Radius } from "@/src/theme/radius";
import { Shadow } from "@/src/theme/shadow";
import { Spacing } from "@/src/theme/spacing";
import { Inquiry } from "@/src/types/inquiry";
import { AppStackParamList } from "@/src/types/navigation";
import { emitDataChanged } from "@/src/utils/dataEvents";
import { formatDateTime } from "@/src/utils/date";

export default function InquiryDetailScreen() {
    const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
    const route = useRoute<RouteProp<AppStackParamList, "InquiryDetail">>();
    const { inquiryId } = route.params;
    const { t, locale } = useLanguage();
    const { showToast } = useToast();

    const [inquiry, setInquiry] = useState<Inquiry | null>(null);
    const [error, setError] = useState<unknown>(null);
    const [refreshing, setRefreshing] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const load = useCallback(async () => {
        try {
            setError(null);
            setInquiry(await inquiryService.getMyInquiry(inquiryId));
        } catch (e) {
            logError("myInquiry", e);
            setError(e);
        }
    }, [inquiryId]);

    useEffect(() => { load(); }, [load]);

    const onRefresh = async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
    };

    const remove = async () => {
        try {
            setDeleting(true);
            await inquiryService.deleteMyInquiry(inquiryId);
            setConfirmDelete(false);
            emitDataChanged("myInquiries");
            showToast(t.support.deleted);
            navigation.goBack();
        } catch (e) {
            logError("deleteMyInquiry", e);
            setConfirmDelete(false);
            showToast(describeError(e, t, t.support.deleteFailed, { 409: t.support.deleteOnlyOpen }), "error");
            emitDataChanged("myInquiries");
            if (isNotFound(e)) navigation.goBack();
            else load();
        } finally {
            setDeleting(false);
        }
    };

    if (!inquiry) {
        return (
            <SafeAreaView style={styles.container} edges={["top"]}>
                <AdminHeader title={t.support.detailTitle} back />
                {error ? (
                    <ErrorState
                        message={describeError(error, t, t.support.loadFailed)}
                        onRetry={isNotFound(error) ? undefined : load}
                        onBack={() => navigation.goBack()}
                    />
                ) : (
                    <View style={styles.scroll}>
                        <Skeleton height={140} radius={Radius.lg} style={{ marginBottom: Spacing.md }} />
                        <Skeleton height={180} radius={Radius.lg} />
                    </View>
                )}
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <AdminHeader
                title={t.support.detailTitle}
                back
                right={inquiry.status === "OPEN" ? (
                    <TouchableOpacity style={styles.trash} onPress={() => setConfirmDelete(true)}
                        accessibilityRole="button" accessibilityLabel={t.support.deleteInquiry}>
                        <Ionicons name="trash-outline" size={20} color={Colors.light.danger} />
                    </TouchableOpacity>
                ) : undefined}
            />
            <ScrollView contentContainerStyle={styles.scroll}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
                <View style={styles.card}>
                    <View style={styles.chips}>
                        <StatusChip label={t.inquiry.status[inquiry.status]} {...INQUIRY_STATUS_COLORS[inquiry.status]} />
                        <StatusChip label={t.inquiry.category[inquiry.category]}
                            color={Colors.light.textBody} background={Colors.light.surfaceMuted} />
                    </View>
                    <Text style={styles.subject}>{inquiry.subject}</Text>
                    <Text style={styles.meta}>{fmt(t.inquiry.sentOn, { date: formatDateTime(inquiry.createdAt, locale) })}</Text>

                    {inquiry.eventId != null || inquiry.eventTitle ? (
                        <TouchableOpacity
                            style={styles.eventRow}
                            disabled={inquiry.eventId == null}
                            onPress={() => inquiry.eventId != null && navigation.navigate("EventDetail", { eventId: inquiry.eventId })}
                            accessibilityRole="button"
                        >
                            <Ionicons name="calendar-outline" size={20}
                                color={inquiry.eventDeleted ? Colors.light.muted : Colors.light.primary} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.small}>{t.inquiry.relatedEvent}</Text>
                                <Text style={[styles.eventTitle, inquiry.eventDeleted && styles.deleted]} numberOfLines={1}>
                                    {inquiry.eventDeleted
                                        ? fmt(t.inquiry.eventDeleted, { title: inquiry.eventTitle ?? "" })
                                        : inquiry.eventTitle}
                                </Text>
                            </View>
                            {inquiry.eventId != null && <Ionicons name="chevron-forward" size={18} color={Colors.light.muted} />}
                        </TouchableOpacity>
                    ) : null}

                    <Text style={styles.body} selectable>{inquiry.message}</Text>
                </View>

                <View style={[styles.card, inquiry.adminReply ? styles.replyCard : null]}>
                    <View style={styles.replyHead}>
                        <Ionicons name="chatbubble-ellipses-outline" size={20} color={Colors.light.primary} />
                        <Text style={styles.cardTitle}>{t.inquiry.adminReply}</Text>
                    </View>
                    {inquiry.adminReply ? (
                        <>
                            <Text style={styles.body} selectable>{inquiry.adminReply}</Text>
                            {inquiry.repliedAt ? (
                                <Text style={styles.meta}>{fmt(t.inquiry.repliedOn, { date: formatDateTime(inquiry.repliedAt, locale) })}</Text>
                            ) : null}
                        </>
                    ) : (
                        <Text style={styles.awaiting}>{t.inquiry.awaitingReply}</Text>
                    )}
                </View>
            </ScrollView>

            <ConfirmDialog
                visible={confirmDelete}
                title={t.support.deleteInquiry}
                message={t.support.deleteConfirm}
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
    replyCard: { borderLeftWidth: 4, borderLeftColor: Colors.light.primary },
    chips: { flexDirection: "row", gap: Spacing.sm },
    subject: { fontSize: 20, fontWeight: "800", color: Colors.light.text, marginTop: Spacing.sm },
    meta: { color: Colors.light.textSecondary, fontSize: 12, marginTop: 6 },
    eventRow: {
        flexDirection: "row", alignItems: "center", gap: Spacing.sm, marginTop: Spacing.md, padding: 12,
        minHeight: 56, borderRadius: Radius.md, backgroundColor: Colors.light.background,
    },
    small: { color: Colors.light.textSecondary, fontSize: 12 },
    eventTitle: { fontWeight: "700", color: Colors.light.text },
    deleted: { color: Colors.light.textSecondary, fontStyle: "italic" },
    body: { color: Colors.light.textBody, lineHeight: 22, marginTop: Spacing.md },
    replyHead: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
    cardTitle: { fontSize: 16, fontWeight: "700", color: Colors.light.text },
    awaiting: { color: Colors.light.textSecondary, marginTop: Spacing.sm, lineHeight: 20 },
});
