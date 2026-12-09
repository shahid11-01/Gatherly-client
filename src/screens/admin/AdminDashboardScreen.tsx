import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useCallback, useEffect, useRef, useState } from "react";
import {
    ActivityIndicator, Image, RefreshControl, ScrollView, StyleSheet,
    Text, TextInput, TouchableOpacity, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getErrorMessage, isForbidden, logError } from "@/src/api/errors";
import ErrorState from "@/src/components/ui/ErrorState";
import * as adminService from "@/src/services/adminService";
import { BrandColors, Colors } from "@/src/theme/colors";
import { Radius } from "@/src/theme/radius";
import { Shadow } from "@/src/theme/shadow";
import { Spacing } from "@/src/theme/spacing";
import { AdminDashboard, AdminUser, PageResponse, Provider, ProviderFilter } from "@/src/types/admin";

const PAGE_SIZE = 10;

const PROVIDER_COLORS: Record<Provider, { bg: string; fg: string }> = {
    LOCAL: { bg: Colors.light.primary, fg: Colors.light.white },
    GOOGLE: { bg: BrandColors.google, fg: Colors.light.white },
    KAKAO: { bg: BrandColors.kakao, fg: BrandColors.kakaoText },
};

const FILTERS: { key: ProviderFilter; label: string }[] = [
    { key: "ALL", label: "All" },
    { key: "LOCAL", label: "Local" },
    { key: "SOCIAL", label: "Social" },
    { key: "GOOGLE", label: "Google" },
    { key: "KAKAO", label: "Kakao" },
];

function filterCount(d: AdminDashboard | null, f: ProviderFilter): number | null {
    if (!d) return null;
    switch (f) {
        case "ALL": return d.totalUsers;
        case "LOCAL": return d.localUsers;
        case "SOCIAL": return d.socialUsers;
        case "GOOGLE": return d.googleUsers;
        case "KAKAO": return d.kakaoUsers;
    }
}

function percent(part: number, total: number) {
    return total === 0 ? 0 : Math.round((part / total) * 100);
}

//현재 페이지 주변 페이지 번호 (최대 5개) + 처음/끝 생략 표시
function pageWindow(current: number, totalPages: number): (number | "...")[] {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i);
    const start = Math.max(1, Math.min(current - 2, totalPages - 6));
    const end = Math.min(totalPages - 2, start + 4);
    const pages: (number | "...")[] = [0];
    if (start > 1) pages.push("...");
    for (let i = start; i <= end; i++) pages.push(i);
    if (end < totalPages - 2) pages.push("...");
    pages.push(totalPages - 1);
    return pages;
}

export default function AdminDashboardScreen() {
    const navigation = useNavigation();

    const [dashboard, setDashboard] = useState<AdminDashboard | null>(null);
    const [users, setUsers] = useState<PageResponse<AdminUser> | null>(null);

    const [filter, setFilter] = useState<ProviderFilter>("ALL");
    const [page, setPage] = useState(0);
    const [search, setSearch] = useState("");
    const [keyword, setKeyword] = useState("");   //debounce 된 검색어

    const [loadingUsers, setLoadingUsers] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    //403: signed-in user is not an admin (role changed, or stale client state)
    const [forbidden, setForbidden] = useState(false);

    //늦게 도착한 이전 요청 응답 무시용
    const requestId = useRef(0);

    const handleError = useCallback((e: unknown) => {
        logError("admin", e);
        if (isForbidden(e)) {
            setForbidden(true);
        } else {
            setError(getErrorMessage(e, "Failed to load admin data. Pull down to retry."));
        }
    }, []);

    const loadDashboard = useCallback(async () => {
        try {
            setDashboard(await adminService.getDashboard());
        } catch (e) {
            handleError(e);
        }
    }, [handleError]);

    const loadUsers = useCallback(async () => {
        const id = ++requestId.current;
        setLoadingUsers(true);
        try {
            const res = await adminService.getUsers(page, filter, keyword, PAGE_SIZE);
            if (id !== requestId.current) return;
            //데이터가 줄어서 현재 페이지가 범위를 벗어나면 마지막 페이지로 이동
            if (res.totalPages > 0 && page >= res.totalPages) {
                setPage(res.totalPages - 1);
                return;
            }
            setUsers(res);
            setError(null);
        } catch (e) {
            if (id === requestId.current) handleError(e);
        } finally {
            if (id === requestId.current) setLoadingUsers(false);
        }
    }, [page, filter, keyword, handleError]);

    useEffect(() => { loadDashboard(); }, [loadDashboard]);
    useEffect(() => { loadUsers(); }, [loadUsers]);

    //검색어 입력 400ms 후 검색
    useEffect(() => {
        const t = setTimeout(() => {
            setKeyword(search.trim());
            setPage(0);
        }, 400);
        return () => clearTimeout(t);
    }, [search]);

    const onRefresh = async () => {
        setRefreshing(true);
        await Promise.all([loadDashboard(), loadUsers()]);
        setRefreshing(false);
    };

    const changeFilter = (f: ProviderFilter) => {
        if (f === filter) return;
        setFilter(f);
        setPage(0);
    };

    const d = dashboard;
    const total = d?.totalUsers ?? 0;

    if (forbidden) {
        return (
            <SafeAreaView style={styles.container} edges={["top"]}>
                <ErrorState
                    message="You don't have permission to view this page."
                    onBack={() => navigation.goBack()}
                />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            {/* Header */}
            <View style={styles.headerRow}>
                <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={10}>
                    <Ionicons name="chevron-back" size={24} color={Colors.light.text} />
                </TouchableOpacity>
                <Text style={styles.header}>Admin Dashboard</Text>
                <TouchableOpacity onPress={onRefresh} hitSlop={10}>
                    <Ionicons name="refresh" size={22} color={Colors.light.text} />
                </TouchableOpacity>
            </View>

            <ScrollView
                contentContainerStyle={styles.scroll}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                keyboardShouldPersistTaps="handled"
            >
                {error && (
                    <View style={styles.errorBox}>
                        <Ionicons name="alert-circle-outline" size={18} color={Colors.light.danger} />
                        <Text style={styles.errorText}>{error}</Text>
                    </View>
                )}

                {/* Users overview */}
                <View style={styles.card}>
                    <Text style={styles.cardLabel}>Total users</Text>
                    <Text style={styles.bigNum}>{d ? total : "—"}</Text>

                    {/* LOCAL / GOOGLE / KAKAO 비율 막대 */}
                    <View style={styles.bar}>
                        {d && total > 0 ? (
                            (["LOCAL", "GOOGLE", "KAKAO"] as Provider[]).map((p) => {
                                const n = p === "LOCAL" ? d.localUsers : p === "GOOGLE" ? d.googleUsers : d.kakaoUsers;
                                return n > 0 ? (
                                    <View key={p} style={{ flex: n, backgroundColor: PROVIDER_COLORS[p].bg }} />
                                ) : null;
                            })
                        ) : (
                            <View style={{ flex: 1, backgroundColor: Colors.light.border }} />
                        )}
                    </View>

                    <BreakdownRow color={PROVIDER_COLORS.LOCAL.bg} label="Local (email)"
                        value={d?.localUsers} pct={percent(d?.localUsers ?? 0, total)} />
                    <BreakdownRow color={Colors.light.secondary} label="Social" bold
                        value={d?.socialUsers} pct={percent(d?.socialUsers ?? 0, total)} />
                    <BreakdownRow color={PROVIDER_COLORS.GOOGLE.bg} label="Google" indent
                        value={d?.googleUsers} pct={percent(d?.googleUsers ?? 0, total)} />
                    <BreakdownRow color={PROVIDER_COLORS.KAKAO.bg} label="Kakao" indent
                        value={d?.kakaoUsers} pct={percent(d?.kakaoUsers ?? 0, total)} />
                </View>

                {/* Stat tiles */}
                <View style={styles.grid}>
                    <StatTile icon="person-add-outline" label="New today" value={d?.newUsersToday} />
                    <StatTile icon="trending-up-outline" label="New (7 days)" value={d?.newUsersThisWeek} />
                    <StatTile icon="calendar-outline" label="Total events" value={d?.totalEvents} />
                    <StatTile icon="time-outline" label="Upcoming events" value={d?.upcomingEvents} />
                </View>

                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Join requests</Text>
                    <View style={styles.requestRow}>
                        <RequestStat label="Pending" value={d?.pendingRequests} color={Colors.light.warning} />
                        <RequestStat label="Approved" value={d?.approvedRequests} color={Colors.light.success} />
                        <RequestStat label="Rejected" value={d?.rejectedRequests} color={Colors.light.danger} />
                    </View>
                </View>

                {/* Users list */}
                <Text style={styles.section}>Users</Text>

                <View style={styles.searchBox}>
                    <Ionicons name="search" size={18} color={Colors.light.textSecondary} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search by name or email"
                        placeholderTextColor={Colors.light.textSecondary}
                        value={search}
                        onChangeText={setSearch}
                        autoCapitalize="none"
                        autoCorrect={false}
                    />
                    {search.length > 0 && (
                        <TouchableOpacity onPress={() => setSearch("")} hitSlop={8}>
                            <Ionicons name="close-circle" size={18} color={Colors.light.textSecondary} />
                        </TouchableOpacity>
                    )}
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                    {FILTERS.map((f) => {
                        const active = f.key === filter;
                        const count = filterCount(d, f.key);
                        return (
                            <TouchableOpacity key={f.key} onPress={() => changeFilter(f.key)}
                                style={[styles.chip, active && styles.chipActive]}>
                                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                                    {f.label}{count !== null ? ` · ${count}` : ""}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>

                <View style={[styles.card, { paddingVertical: 4 }]}>
                    {loadingUsers && !users ? (
                        <ActivityIndicator style={{ marginVertical: 24 }} color={Colors.light.primary} />
                    ) : users && users.content.length > 0 ? (
                        users.content.map((u, i) => (
                            <UserRow key={u.userId} user={u} last={i === users.content.length - 1} />
                        ))
                    ) : (
                        <Text style={styles.empty}>No users found</Text>
                    )}
                    {loadingUsers && users && (
                        <View style={styles.listOverlay}>
                            <ActivityIndicator color={Colors.light.primary} />
                        </View>
                    )}
                </View>

                {users && users.totalPages > 0 && (
                    <Pagination
                        page={users.page}
                        totalPages={users.totalPages}
                        total={users.total}
                        size={users.size}
                        count={users.content.length}
                        disabled={loadingUsers}
                        onChange={setPage}
                    />
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

function BreakdownRow({ color, label, value, pct, indent, bold }: {
    color: string; label: string; value?: number; pct: number; indent?: boolean; bold?: boolean;
}) {
    return (
        <View style={[styles.breakRow, indent && { paddingLeft: 20 }]}>
            <View style={[styles.dot, { backgroundColor: color }]} />
            <Text style={[styles.breakLabel, bold && { fontWeight: "700" }, indent && { color: Colors.light.textSecondary }]}>
                {label}
            </Text>
            <Text style={[styles.breakValue, bold && { fontWeight: "800" }]}>{value ?? "—"}</Text>
            <Text style={styles.breakPct}>{value !== undefined ? `${pct}%` : ""}</Text>
        </View>
    );
}

function StatTile({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value?: number }) {
    return (
        <View style={styles.tile}>
            <Ionicons name={icon} size={20} color={Colors.light.primary} />
            <Text style={styles.tileNum}>{value ?? "—"}</Text>
            <Text style={styles.tileLabel}>{label}</Text>
        </View>
    );
}

function RequestStat({ label, value, color }: { label: string; value?: number; color: string }) {
    return (
        <View style={styles.requestStat}>
            <Text style={[styles.requestNum, { color }]}>{value ?? "—"}</Text>
            <Text style={styles.tileLabel}>{label}</Text>
        </View>
    );
}

function UserRow({ user, last }: { user: AdminUser; last: boolean }) {
    const pc = PROVIDER_COLORS[user.provider];
    return (
        <View style={[styles.userRow, !last && styles.userRowBorder]}>
            <View style={styles.avatar}>
                {user.profileImageUrl
                    ? <Image source={{ uri: user.profileImageUrl }} style={styles.avatarImg} />
                    : <Ionicons name="person" size={18} color={Colors.light.muted} />}
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Text style={styles.userName} numberOfLines={1}>{user.userName}</Text>
                    {user.role === "ADMIN" && (
                        <View style={styles.adminBadge}><Text style={styles.adminBadgeText}>ADMIN</Text></View>
                    )}
                </View>
                <Text style={styles.userEmail} numberOfLines={1}>{user.email}</Text>
                <Text style={styles.userDate}>Joined {user.createdAt ? user.createdAt.slice(0, 10) : "—"}</Text>
            </View>
            <View style={[styles.providerBadge, { backgroundColor: pc.bg }]}>
                <Text style={[styles.providerText, { color: pc.fg }]}>{user.provider}</Text>
            </View>
        </View>
    );
}

function Pagination({ page, totalPages, total, size, count, disabled, onChange }: {
    page: number; totalPages: number; total: number; size: number; count: number;
    disabled: boolean; onChange: (p: number) => void;
}) {
    const from = page * size + 1;
    const to = page * size + count;
    const go = (p: number) => { if (!disabled && p >= 0 && p < totalPages && p !== page) onChange(p); };

    return (
        <View style={{ alignItems: "center", marginTop: Spacing.md }}>
            <View style={styles.pager}>
                <TouchableOpacity onPress={() => go(page - 1)} disabled={page === 0}
                    style={[styles.pageBtn, page === 0 && styles.pageBtnDisabled]}>
                    <Ionicons name="chevron-back" size={16} color={Colors.light.text} />
                </TouchableOpacity>

                {pageWindow(page, totalPages).map((p, i) =>
                    p === "..." ? (
                        <Text key={`e${i}`} style={styles.ellipsis}>…</Text>
                    ) : (
                        <TouchableOpacity key={p} onPress={() => go(p)}
                            style={[styles.pageBtn, p === page && styles.pageBtnActive]}>
                            <Text style={[styles.pageText, p === page && styles.pageTextActive]}>{p + 1}</Text>
                        </TouchableOpacity>
                    )
                )}

                <TouchableOpacity onPress={() => go(page + 1)} disabled={page >= totalPages - 1}
                    style={[styles.pageBtn, page >= totalPages - 1 && styles.pageBtnDisabled]}>
                    <Ionicons name="chevron-forward" size={16} color={Colors.light.text} />
                </TouchableOpacity>
            </View>
            <Text style={styles.pageInfo}>Showing {from}–{to} of {total}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background },
    headerRow: {
        flexDirection: "row", justifyContent: "space-between", alignItems: "center",
        paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm,
    },
    header: { fontSize: 20, fontWeight: "800", color: Colors.light.text },
    scroll: { padding: Spacing.lg, paddingTop: Spacing.sm, paddingBottom: Spacing.xxl },

    errorBox: {
        flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: Colors.light.dangerSoft,
        borderRadius: Radius.md, padding: 12, marginBottom: Spacing.md,
    },
    errorText: { color: Colors.light.danger, flex: 1 },

    card: {
        backgroundColor: Colors.light.surface, borderRadius: Radius.lg, padding: Spacing.md,
        marginBottom: Spacing.md, ...Shadow.card,
    },
    cardLabel: { color: Colors.light.textSecondary, fontSize: 13 },
    cardTitle: { fontSize: 16, fontWeight: "700", color: Colors.light.text },
    bigNum: { fontSize: 34, fontWeight: "800", color: Colors.light.text, marginTop: 2 },

    bar: {
        flexDirection: "row", height: 10, borderRadius: Radius.full, overflow: "hidden",
        marginTop: Spacing.sm, marginBottom: Spacing.sm, gap: 2,
    },
    breakRow: { flexDirection: "row", alignItems: "center", paddingVertical: 6 },
    dot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
    breakLabel: { flex: 1, color: Colors.light.text },
    breakValue: { fontWeight: "700", color: Colors.light.text, minWidth: 40, textAlign: "right" },
    breakPct: { color: Colors.light.textSecondary, width: 48, textAlign: "right", fontSize: 13 },

    grid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: Spacing.md },
    tile: {
        flexBasis: "47%", flexGrow: 1, backgroundColor: Colors.light.surface, borderRadius: Radius.lg,
        padding: Spacing.md, ...Shadow.card,
    },
    tileNum: { fontSize: 22, fontWeight: "800", color: Colors.light.text, marginTop: 6 },
    tileLabel: { color: Colors.light.textSecondary, fontSize: 13, marginTop: 2 },

    requestRow: { flexDirection: "row", marginTop: Spacing.sm },
    requestStat: { flex: 1, alignItems: "center" },
    requestNum: { fontSize: 22, fontWeight: "800" },

    section: { fontSize: 18, fontWeight: "700", color: Colors.light.text, marginTop: Spacing.sm, marginBottom: 10 },

    searchBox: {
        flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: Colors.light.surface,
        borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.light.border,
        paddingHorizontal: 12, height: 44,
    },
    searchInput: { flex: 1, color: Colors.light.text, fontSize: 15 },

    chips: { gap: 8, paddingVertical: Spacing.md },
    chip: {
        paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.full,
        backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Colors.light.border,
    },
    chipActive: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
    chipText: { color: Colors.light.text, fontWeight: "600", fontSize: 13 },
    chipTextActive: { color: Colors.light.white },

    userRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
    userRowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.light.border },
    avatar: {
        width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.light.border,
        justifyContent: "center", alignItems: "center", overflow: "hidden",
    },
    avatarImg: { width: 40, height: 40 },
    userName: { fontWeight: "700", color: Colors.light.text, flexShrink: 1 },
    userEmail: { color: Colors.light.textSecondary, fontSize: 13 },
    userDate: { color: Colors.light.muted, fontSize: 12, marginTop: 2 },
    adminBadge: { backgroundColor: Colors.light.primarySoft, borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1 },
    adminBadgeText: { color: Colors.light.primary, fontSize: 10, fontWeight: "800" },
    providerBadge: { borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 4 },
    providerText: { fontSize: 11, fontWeight: "800" },

    listOverlay: {
        ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(255,255,255,0.6)",
        justifyContent: "center", alignItems: "center", borderRadius: Radius.lg,
    },
    empty: { color: Colors.light.muted, textAlign: "center", marginVertical: 24 },

    pager: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap", justifyContent: "center" },
    pageBtn: {
        minWidth: 36, height: 36, borderRadius: Radius.sm, justifyContent: "center", alignItems: "center",
        backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Colors.light.border, paddingHorizontal: 6,
    },
    pageBtnActive: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
    pageBtnDisabled: { opacity: 0.4 },
    pageText: { color: Colors.light.text, fontWeight: "600" },
    pageTextActive: { color: Colors.light.white },
    ellipsis: { color: Colors.light.textSecondary, paddingHorizontal: 2 },
    pageInfo: { color: Colors.light.textSecondary, fontSize: 12, marginTop: 8 },
});
