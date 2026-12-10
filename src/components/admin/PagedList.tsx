import { Ionicons } from "@expo/vector-icons";
import { ReactElement, ReactNode } from "react";
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";

import { describeError } from "@/src/api/errors";
import EmptyState from "@/src/components/ui/EmptyState";
import ErrorState from "@/src/components/ui/ErrorState";
import { ListSkeleton } from "@/src/components/ui/Skeleton";
import { useLanguage } from "@/src/context/LangaugeContext";
import { usePagedList } from "@/src/hooks/usePagedList";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";

interface PagedListProps<T> {
    list: ReturnType<typeof usePagedList<T>>;
    renderItem: (item: T) => ReactElement;
    keyOf: (item: T) => string | number;
    header?: ReactNode;
    emptyTitle: string;
    emptySubtitle?: string;
    emptyIcon?: keyof typeof Ionicons.glyphMap;
    emptyAction?: ReactNode;
    loadFailed: string;
    squareSkeleton?: boolean;
}

//FlatList with skeleton, pull to refresh, infinite scroll, empty and error states
export default function PagedList<T>({
    list, renderItem, keyOf, header, emptyTitle, emptySubtitle, emptyIcon, emptyAction, loadFailed, squareSkeleton,
}: PagedListProps<T>) {
    const { t } = useLanguage();
    const hasItems = list.items.length > 0;

    let body: ReactElement | null = null;
    if (list.initialLoading && !hasItems) {
        body = <ListSkeleton square={squareSkeleton} />;
    } else if (list.error && !hasItems) {
        body = <ErrorState message={describeError(list.error, t, loadFailed)} onRetry={list.reload} />;
    } else if (!hasItems) {
        body = <EmptyState icon={emptyIcon} title={emptyTitle} subtitle={emptySubtitle} action={emptyAction} />;
    }

    return (
        <FlatList
            data={body ? [] : list.items}
            keyExtractor={(item) => String(keyOf(item))}
            renderItem={({ item }) => renderItem(item)}
            ListHeaderComponent={<>{header}{body}</>}
            ListFooterComponent={hasItems ? (
                list.loadingMore ? (
                    <View style={styles.footer}>
                        <ActivityIndicator color={Colors.light.primary} />
                        <Text style={styles.footerText}>{t.common.loadingMore}</Text>
                    </View>
                ) : list.error ? (
                    <ErrorState compact message={describeError(list.error, t, loadFailed)} onRetry={list.loadMore} />
                ) : (
                    <Text style={styles.total}>{list.items.length} / {list.total}</Text>
                )
            ) : null}
            onEndReached={() => { if (!list.error) list.loadMore(); }}
            onEndReachedThreshold={0.4}
            refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} />}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
        />
    );
}

const styles = StyleSheet.create({
    content: { paddingBottom: Spacing.xxl },
    footer: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: Spacing.sm, padding: Spacing.md },
    footerText: { color: Colors.light.textSecondary },
    total: { textAlign: "center", color: Colors.light.muted, fontSize: 12, padding: Spacing.md },
});
