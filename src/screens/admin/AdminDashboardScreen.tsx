import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { describeError, logError } from "@/src/api/errors";
import AdminHeader from "@/src/components/admin/AdminHeader";
import { EventRow, InquiryRow, UserRow } from "@/src/components/admin/Rows";
import ErrorState from "@/src/components/ui/ErrorState";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { INQUIRY_STATUS_COLORS, PROVIDER_COLORS } from "@/src/constants/statusColors";
import { useLanguage } from "@/src/context/LangaugeContext";
import { useForbiddenRecovery } from "@/src/hooks/useForbiddenRecovery";
import * as adminService from "@/src/services/adminService";
import { Colors } from "@/src/theme/colors";
import { Radius } from "@/src/theme/radius";
import { Shadow } from "@/src/theme/shadow";
import { Spacing } from "@/src/theme/spacing";
import { AdminDashboard } from "@/src/types/admin";
import { AdminTabNavigation } from "@/src/types/navigation";
import { useDataChanged } from "@/src/utils/dataEvents";

type IconName = keyof typeof Ionicons.glyphMap;

function percent(part: number, total: number) {
    return total === 0 ? 0 : Math.round((part / total) * 100);
}

export default function AdminDashboardScreen() {
    const navigation = useNavigation<AdminTabNavigation>();
    const { t } = useLanguage();
    const recoverForbidden = useForbiddenRecovery();

    const [data, setData] = useState<AdminDashboard | null>(null);
    const [refreshing, setRefreshing] = useState(false);
    //raw error; translated at render time so it follows the language
    const [error, setError] = useState<unknown>(null);

    const load = useCallback(async () => {
        try {
            setData(await adminService.getDashboard());
            setError(null);
        } catch (e) {
            logError("adminDashboard", e);
            recoverForbidden(e);
            setError(e);
        }
    }, [recoverForbidden]);

    useEffect(() => { load(); }, [load]);
    //any edit or delete elsewhere in the admin area refreshes the numbers
    useDataChanged(["users", "events", "inquiries"], load);

    const onRefresh = async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
    };

    const header = (
        <AdminHeader
            title={t.admin.title}
            subtitle={t.admin.subtitle}
            right={(
                <TouchableOpacity onPress={onRefresh} style={styles.iconBtn} accessibilityRole="button"
                    accessibilityLabel={t.common.tryAgain}>
                    <Ionicons name="refresh" size={20} color={Colors.light.text} />
                </TouchableOpacity>
            )}
        />
    );

    if (!data) {
        return (
            <SafeAreaView style={styles.container} edges={["top"]}>
                {header}
                {error ? (
                    <ErrorState message={describeError(error, t, t.admin.loadFailed)} onRetry={load} />
                ) : (
                    <View style={styles.scroll}>
                        <View style={styles.grid}>
                            {[0, 1, 2, 3].map((i) => <Skeleton key={i} height={104} radius={Radius.lg} style={styles.tileSkeleton} />)}
                        </View>
                        <Skeleton height={140} radius={Radius.lg} style={{ marginBottom: Spacing.md }} />
                        <Skeleton height={220} radius={Radius.lg} />
                    </View>
                )}
            </SafeAreaView>
        );
    }

    const d = data;
    //the service already normalizes these; "?? []" keeps the screen safe even if that ever changes
    const latestUsers = d.latestUsers ?? [];
    const latestEvents = d.latestEvents ?? [];
    const latestInquiries = d.latestInquiries ?? [];
    const categories = [...(d.eventsPerCategory ?? [])].sort((a, b) => b.count - a.count);
    const maxCategory = Math.max(1, ...categories.map((c) => c.count));

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            {header}
            <ScrollView
                contentContainerStyle={styles.scroll}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            >
                {error ? (
                    <View style={styles.errorBox}>
                        <Ionicons name="alert-circle-outline" size={18} color={Colors.light.danger} />
                        <Text style={styles.errorText}>{describeError(error, t, t.admin.loadFailed)}</Text>
                    </View>
                ) : null}

                {/* KPI cards */}
                <View style={styles.grid}>
                    <StatCard icon="people" color={Colors.light.primary} label={t.admin.totalUsers}
                        value={d.totalUsers} delta={d.newUsersThisWeek}
                        onPress={() => navigation.navigate("AdminUsers")} />
                    <StatCard icon="calendar" color={Colors.light.secondary} label={t.admin.totalEvents}
                        value={d.totalEvents} delta={d.newEvents7Days}
                        onPress={() => navigation.navigate("AdminEvents")} />
                    <StatCard icon="person-add" color={Colors.light.success} label={t.admin.participants}
                        value={d.approvedRequests} />
                    <StatCard icon="chatbubbles" color={Colors.light.warning} label={t.admin.openInquiries}
                        value={d.openInquiries} onPress={() => navigation.navigate("AdminInquiries")} />
                </View>

                {/* Growth */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>{t.admin.growth}</Text>
                    <View style={styles.growthHead}>
                        <Text style={[styles.growthLabel, { flex: 1 }]} />
                        <Text style={styles.growthCol}>{t.admin.last7Days}</Text>
                        <Text style={styles.growthCol}>{t.admin.last30Days}</Text>
                    </View>
                    <GrowthRow icon="person-add-outline" label={t.admin.newUsers} a={d.newUsersThisWeek} b={d.newUsers30Days} />
                    <GrowthRow icon="calendar-outline" label={t.admin.newEvents} a={d.newEvents7Days} b={d.newEvents30Days} />
                </View>

                {/* Events per category */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>{t.admin.eventsPerCategory}</Text>
                    {categories.map((c) => (
                        <View key={c.category} style={styles.barRow}
                            accessible accessibilityLabel={`${t.categories[c.category]} ${c.count}`}>
                            <Text style={styles.barLabel} numberOfLines={1}>{t.categories[c.category]}</Text>
                            <View style={styles.barTrack}>
                                <View style={[styles.barFill, { width: `${(c.count / maxCategory) * 100}%` }]} />
                            </View>
                            <Text style={styles.barValue}>{c.count}</Text>
                        </View>
                    ))}
                </View>

                {/* Sign-in methods + inquiries */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>{t.admin.signInMethods}</Text>
                    <View style={styles.stack}>
                        {d.totalUsers > 0 ? (
                            ([
                                ["LOCAL", d.localUsers],
                                ["GOOGLE", d.googleUsers],
                                ["KAKAO", d.kakaoUsers],
                            ] as const).map(([p, n]) => n > 0 ? (
                                <View key={p} style={{ flex: n, backgroundColor: PROVIDER_COLORS[p].background }} />
                            ) : null)
                        ) : <View style={{ flex: 1, backgroundColor: Colors.light.border }} />}
                    </View>
                    <Legend color={PROVIDER_COLORS.LOCAL.background} label={t.admin.localEmail}
                        value={d.localUsers} pct={percent(d.localUsers, d.totalUsers)} />
                    <Legend color={PROVIDER_COLORS.GOOGLE.background} label="Google"
                        value={d.googleUsers} pct={percent(d.googleUsers, d.totalUsers)} />
                    <Legend color={PROVIDER_COLORS.KAKAO.background} label="Kakao"
                        value={d.kakaoUsers} pct={percent(d.kakaoUsers, d.totalUsers)} />
                </View>

                <View style={styles.twoCol}>
                    <View style={[styles.card, styles.halfCard]}>
                        <Text style={styles.cardTitle}>{t.admin.inquiryOverview}</Text>
                        <MiniStat label={t.inquiry.status.OPEN} value={d.openInquiries} color={INQUIRY_STATUS_COLORS.OPEN.color} />
                        <MiniStat label={t.inquiry.status.IN_PROGRESS} value={d.inProgressInquiries}
                            color={INQUIRY_STATUS_COLORS.IN_PROGRESS.color} />
                        <MiniStat label={t.inquiry.status.RESOLVED} value={d.resolvedInquiries}
                            color={INQUIRY_STATUS_COLORS.RESOLVED.color} />
                    </View>
                    <View style={[styles.card, styles.halfCard]}>
                        <Text style={styles.cardTitle}>{t.admin.joinRequests}</Text>
                        <MiniStat label={t.admin.pending} value={d.pendingRequests} color={Colors.light.warning} />
                        <MiniStat label={t.admin.approved} value={d.approvedRequests} color={Colors.light.success} />
                        <MiniStat label={t.admin.rejected} value={d.rejectedRequests} color={Colors.light.danger} />
                    </View>
                </View>

                {/* Recent activity */}
                <SectionHeader title={t.admin.recentUsers} onSeeAll={() => navigation.navigate("AdminUsers")} />
                <View style={styles.listCard}>
                    {latestUsers.length === 0 ? <Text style={styles.empty}>{t.admin.nothingYet}</Text> : null}
                    {latestUsers.map((u) => (
                        <UserRow key={u.userId} user={u} flat
                            onPress={() => navigation.navigate("AdminUserDetail", { userId: u.userId })} />
                    ))}
                </View>

                <SectionHeader title={t.admin.recentEvents} onSeeAll={() => navigation.navigate("AdminEvents")} />
                <View style={styles.listCard}>
                    {latestEvents.length === 0 ? <Text style={styles.empty}>{t.admin.nothingYet}</Text> : null}
                    {latestEvents.map((e) => (
                        <EventRow key={e.eventId} event={e} flat
                            onPress={() => navigation.navigate("AdminEventDetail", { eventId: e.eventId })} />
                    ))}
                </View>

                <SectionHeader title={t.admin.recentInquiries} onSeeAll={() => navigation.navigate("AdminInquiries")} />
                <View style={styles.listCard}>
                    {latestInquiries.length === 0 ? <Text style={styles.empty}>{t.admin.nothingYet}</Text> : null}
                    {latestInquiries.map((i) => (
                        <InquiryRow key={i.inquiryId} inquiry={i} flat
                            onPress={() => navigation.navigate("AdminInquiryDetail", { inquiryId: i.inquiryId })} />
                    ))}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

function StatCard({ icon, color, label, value, delta, onPress }: {
    icon: IconName; color: string; label: string; value: number; delta?: number; onPress?: () => void;
}) {
    return (
        <TouchableOpacity style={styles.tile} onPress={onPress} disabled={!onPress} activeOpacity={0.85}
            accessibilityRole={onPress ? "button" : undefined} accessibilityLabel={`${label} ${value}`}>
            <View style={[styles.tileIcon, { backgroundColor: `${color}1A` }]}>
                <Ionicons name={icon} size={20} color={color} />
            </View>
            <Text style={styles.tileNum}>{value}</Text>
            <View style={styles.tileFoot}>
                <Text style={styles.tileLabel} numberOfLines={1}>{label}</Text>
                {delta ? <Text style={styles.delta}>+{delta}</Text> : null}
            </View>
        </TouchableOpacity>
    );
}

function GrowthRow({ icon, label, a, b }: { icon: IconName; label: string; a: number; b: number }) {
    return (
        <View style={styles.growthRow}>
            <Ionicons name={icon} size={18} color={Colors.light.primary} />
            <Text style={styles.growthLabel}>{label}</Text>
            <Text style={styles.growthValue}>{a}</Text>
            <Text style={styles.growthValue}>{b}</Text>
        </View>
    );
}

function Legend({ color, label, value, pct }: { color: string; label: string; value: number; pct: number }) {
    return (
        <View style={styles.legendRow}>
            <View style={[styles.dot, { backgroundColor: color }]} />
            <Text style={styles.legendLabel}>{label}</Text>
            <Text style={styles.legendValue}>{value}</Text>
            <Text style={styles.legendPct}>{pct}%</Text>
        </View>
    );
}

function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
    return (
        <View style={styles.miniRow}>
            <View style={[styles.dot, { backgroundColor: color }]} />
            <Text style={styles.miniLabel} numberOfLines={1}>{label}</Text>
            <Text style={[styles.miniValue, { color }]}>{value}</Text>
        </View>
    );
}

function SectionHeader({ title, onSeeAll }: { title: string; onSeeAll: () => void }) {
    const { t } = useLanguage();
    return (
        <View style={styles.sectionRow}>
            <Text style={styles.section}>{title}</Text>
            <TouchableOpacity onPress={onSeeAll} hitSlop={10} accessibilityRole="button">
                <Text style={styles.seeAll}>{t.admin.seeAll}</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background },
    scroll: { padding: Spacing.lg, paddingTop: Spacing.sm, paddingBottom: Spacing.xxl },
    iconBtn: {
        width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.light.surface,
        justifyContent: "center", alignItems: "center", borderWidth: 1, borderColor: Colors.light.border,
    },

    errorBox: {
        flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: Colors.light.dangerSoft,
        borderRadius: Radius.md, padding: 12, marginBottom: Spacing.md,
    },
    errorText: { color: Colors.light.danger, flex: 1 },

    grid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: Spacing.md },
    tileSkeleton: { flexBasis: "47%", flexGrow: 1 },
    tile: {
        flexBasis: "47%", flexGrow: 1, backgroundColor: Colors.light.surface, borderRadius: Radius.lg,
        padding: Spacing.md, ...Shadow.card, shadowOpacity: 0.05, elevation: 2,
    },
    tileIcon: { width: 36, height: 36, borderRadius: 18, justifyContent: "center", alignItems: "center" },
    tileNum: { fontSize: 26, fontWeight: "800", color: Colors.light.text, marginTop: Spacing.sm },
    tileFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 4 },
    tileLabel: { color: Colors.light.textSecondary, fontSize: 13, flexShrink: 1 },
    delta: {
        color: Colors.light.success, fontSize: 12, fontWeight: "800",
        backgroundColor: "#DCFCE7", borderRadius: Radius.full, paddingHorizontal: 6, paddingVertical: 1,
    },

    card: {
        backgroundColor: Colors.light.surface, borderRadius: Radius.lg, padding: Spacing.md,
        marginBottom: Spacing.md, ...Shadow.card, shadowOpacity: 0.05, elevation: 2,
    },
    cardTitle: { fontSize: 16, fontWeight: "700", color: Colors.light.text, marginBottom: Spacing.sm },

    growthHead: { flexDirection: "row", alignItems: "center" },
    growthRow: {
        flexDirection: "row", alignItems: "center", gap: Spacing.sm, paddingVertical: 10,
        borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.light.border,
    },
    growthLabel: { flex: 1, color: Colors.light.text },
    growthCol: { width: 64, textAlign: "right", color: Colors.light.textSecondary, fontSize: 12, fontWeight: "600" },
    growthValue: { width: 64, textAlign: "right", fontWeight: "800", color: Colors.light.text, fontSize: 16 },

    barRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, paddingVertical: 5 },
    barLabel: { width: 92, color: Colors.light.textBody, fontSize: 13 },
    barTrack: { flex: 1, height: 10, borderRadius: Radius.full, backgroundColor: Colors.light.surfaceMuted, overflow: "hidden" },
    barFill: { height: "100%", borderRadius: Radius.full, backgroundColor: Colors.light.primary },
    barValue: { width: 32, textAlign: "right", fontWeight: "700", color: Colors.light.text },

    stack: {
        flexDirection: "row", height: 10, borderRadius: Radius.full, overflow: "hidden",
        marginBottom: Spacing.sm, gap: 2,
    },
    legendRow: { flexDirection: "row", alignItems: "center", paddingVertical: 5 },
    dot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
    legendLabel: { flex: 1, color: Colors.light.text },
    legendValue: { fontWeight: "700", color: Colors.light.text, minWidth: 40, textAlign: "right" },
    legendPct: { color: Colors.light.textSecondary, width: 48, textAlign: "right", fontSize: 13 },

    twoCol: { flexDirection: "row", gap: 12 },
    halfCard: { flex: 1 },
    miniRow: { flexDirection: "row", alignItems: "center", paddingVertical: 5 },
    miniLabel: { flex: 1, color: Colors.light.textBody, fontSize: 13 },
    miniValue: { fontWeight: "800", fontSize: 16 },

    sectionRow: {
        flexDirection: "row", justifyContent: "space-between", alignItems: "center",
        marginTop: Spacing.sm, marginBottom: Spacing.sm,
    },
    section: { fontSize: 18, fontWeight: "700", color: Colors.light.text },
    seeAll: { color: Colors.light.primary, fontWeight: "700", paddingVertical: 6 },
    listCard: {
        backgroundColor: Colors.light.surface, borderRadius: Radius.lg, paddingHorizontal: Spacing.md,
        marginBottom: Spacing.md, ...Shadow.card, shadowOpacity: 0.05, elevation: 2,
    },
    empty: { color: Colors.light.muted, textAlign: "center", paddingVertical: Spacing.lg },
});
