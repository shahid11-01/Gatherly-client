import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import Avatar from "@/src/components/admin/Avatar";
import { StatusChip } from "@/src/components/ui/Chip";
import RemoteImage from "@/src/components/ui/RemoteImage";
import { EVENT_STATUS_COLORS, INQUIRY_STATUS_COLORS, PROVIDER_COLORS, ROLE_COLORS } from "@/src/constants/statusColors";
import { useLanguage } from "@/src/context/LangaugeContext";
import { fmt } from "@/src/localization";
import { Colors } from "@/src/theme/colors";
import { Radius } from "@/src/theme/radius";
import { Shadow } from "@/src/theme/shadow";
import { Spacing } from "@/src/theme/spacing";
import { AdminEvent, AdminUser } from "@/src/types/admin";
import { Inquiry } from "@/src/types/inquiry";
import { formatDate, formatEventDate } from "@/src/utils/date";

//brand names stay untranslated; LOCAL uses the translated "Local" label
const PROVIDER_LABEL = { GOOGLE: "Google", KAKAO: "Kakao" } as const;

export function UserRow({ user, onPress, flat = false }: { user: AdminUser; onPress: () => void; flat?: boolean }) {
    const { t, locale } = useLanguage();
    const provider = PROVIDER_COLORS[user.provider];
    return (
        <TouchableOpacity style={[styles.row, !flat && styles.card]} onPress={onPress} activeOpacity={0.8}
            accessibilityRole="button" accessibilityLabel={user.userName}>
            <Avatar uri={user.profileImageUrl} size={48} />
            <View style={styles.body}>
                <View style={styles.titleRow}>
                    <Text style={styles.title} numberOfLines={1}>{user.userName}</Text>
                    {user.role === "ADMIN" && (
                        <StatusChip label={t.adminUsers.roleAdmin} {...ROLE_COLORS.ADMIN} />
                    )}
                </View>
                <Text style={styles.sub} numberOfLines={1}>{user.email}</Text>
                <Text style={styles.meta}>
                    {fmt(t.admin.joinedOn, { date: user.createdAt ? formatDate(user.createdAt, locale) : "—" })}
                </Text>
            </View>
            <StatusChip label={user.provider === "LOCAL" ? t.admin.local : PROVIDER_LABEL[user.provider]}
                color={provider.color} background={provider.background} />
        </TouchableOpacity>
    );
}

export function EventRow({ event, onPress, flat = false }: { event: AdminEvent; onPress: () => void; flat?: boolean }) {
    const { t, locale } = useLanguage();
    return (
        <TouchableOpacity style={[styles.row, !flat && styles.card]} onPress={onPress} activeOpacity={0.8}
            accessibilityRole="button" accessibilityLabel={event.title}>
            <RemoteImage
                uri={event.thumbnailUrl}
                style={styles.thumb}
                fallbackStyle={styles.thumbFallback}
                fallback={<Ionicons name="image-outline" size={20} color={Colors.light.muted} />}
            />
            <View style={styles.body}>
                <Text style={styles.title} numberOfLines={1}>{event.title}</Text>
                <Text style={styles.sub} numberOfLines={1}>
                    {t.categories[event.category]} · {event.hostName ?? "—"}
                </Text>
                <Text style={styles.meta} numberOfLines={1}>
                    {formatEventDate(event.startDate, locale)} · {fmt(t.adminEvents.participantsCount,
                        { approved: event.approvedCount, max: event.maxParticipants })}
                </Text>
            </View>
            <StatusChip label={t.adminEvents.status[event.status]} {...EVENT_STATUS_COLORS[event.status]} />
        </TouchableOpacity>
    );
}

export function InquiryRow({ inquiry, onPress, flat = false, showUser = true }: {
    inquiry: Inquiry; onPress: () => void; flat?: boolean; showUser?: boolean;
}) {
    const { t, locale } = useLanguage();
    return (
        <TouchableOpacity style={[styles.row, styles.top, !flat && styles.card]} onPress={onPress} activeOpacity={0.8}
            accessibilityRole="button" accessibilityLabel={inquiry.subject}>
            <View style={styles.inquiryIcon}>
                <Ionicons
                    name={inquiry.category === "BUG" ? "bug-outline" : inquiry.category === "ACCOUNT"
                        ? "person-outline" : inquiry.category === "EVENT" ? "calendar-outline" : "help-circle-outline"}
                    size={20}
                    color={Colors.light.primary}
                />
            </View>
            <View style={styles.body}>
                <Text style={styles.title} numberOfLines={1}>{inquiry.subject}</Text>
                <Text style={styles.sub} numberOfLines={2}>{inquiry.message}</Text>
                <Text style={styles.meta} numberOfLines={1}>
                    {t.inquiry.category[inquiry.category]}
                    {showUser ? ` · ${inquiry.userName}` : ""}
                    {` · ${formatDate(inquiry.createdAt, locale)}`}
                </Text>
            </View>
            <StatusChip label={t.inquiry.status[inquiry.status]} {...INQUIRY_STATUS_COLORS[inquiry.status]} />
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: Spacing.md, paddingVertical: 12, minHeight: 72 },
    top: { alignItems: "flex-start" },
    card: {
        backgroundColor: Colors.light.surface, borderRadius: Radius.lg, paddingHorizontal: Spacing.md,
        marginHorizontal: Spacing.lg, marginBottom: Spacing.sm, ...Shadow.card, shadowOpacity: 0.05, elevation: 2,
    },
    body: { flex: 1, minWidth: 0, gap: 2 },
    titleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
    title: { fontWeight: "700", color: Colors.light.text, fontSize: 15, flexShrink: 1 },
    sub: { color: Colors.light.textSecondary, fontSize: 13 },
    meta: { color: Colors.light.muted, fontSize: 12 },
    thumb: { width: 56, height: 56, borderRadius: Radius.md },
    thumbFallback: { backgroundColor: Colors.light.surfaceMuted, justifyContent: "center", alignItems: "center" },
    inquiryIcon: {
        width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.light.primarySoft,
        justifyContent: "center", alignItems: "center",
    },
});
