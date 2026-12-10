import { useNavigation } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AdminHeader from "@/src/components/admin/AdminHeader";
import PagedList from "@/src/components/admin/PagedList";
import { EventRow } from "@/src/components/admin/Rows";
import { ChipOption, FilterChipRow } from "@/src/components/ui/FilterChip";
import SearchBar from "@/src/components/ui/SearchBar";
import { EVENT_CATEGORIES } from "@/src/constants/categories";
import { useLanguage } from "@/src/context/LangaugeContext";
import { useForbiddenRecovery } from "@/src/hooks/useForbiddenRecovery";
import { usePagedList } from "@/src/hooks/usePagedList";
import * as adminService from "@/src/services/adminService";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";
import { AdminEvent, EventStatusFilter } from "@/src/types/admin";
import { EventCategory } from "@/src/types/event";
import { AdminTabNavigation } from "@/src/types/navigation";
import { useDataChanged } from "@/src/utils/dataEvents";

const keyOf = (e: AdminEvent) => e.eventId;

export default function AdminEventsScreen() {
    const navigation = useNavigation<AdminTabNavigation>();
    const { t } = useLanguage();
    const recoverForbidden = useForbiddenRecovery();
    const [keyword, setKeyword] = useState("");
    const [status, setStatus] = useState<EventStatusFilter>("ALL");
    const [category, setCategory] = useState<EventCategory | null>(null);

    const fetchPage = useCallback(
        (page: number) => adminService.getEvents(page, { keyword, status, category }, 15),
        [keyword, status, category],
    );
    const list = usePagedList(fetchPage, keyOf);
    useEffect(() => { if (list.error) recoverForbidden(list.error); }, [list.error, recoverForbidden]);
    //a deleted user also removes their hosted events
    useDataChanged(["events", "users"], list.silentReload);

    const statusOptions: ChipOption<EventStatusFilter>[] = [
        { value: "ALL", label: t.adminEvents.allStatuses },
        { value: "UPCOMING", label: t.adminEvents.status.UPCOMING },
        { value: "ONGOING", label: t.adminEvents.status.ONGOING },
        { value: "ENDED", label: t.adminEvents.status.ENDED },
    ];
    const categoryOptions: ChipOption<EventCategory | null>[] = [
        { value: null, label: t.adminEvents.allCategories },
        ...EVENT_CATEGORIES.map((c) => ({ value: c, label: t.categories[c] })),
    ];

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <AdminHeader title={t.adminEvents.title} />
            <SearchBar placeholder={t.adminEvents.searchPlaceholder} onSearch={setKeyword} />
            <FilterChipRow options={statusOptions} value={status} onChange={setStatus} />
            <PagedList
                list={list}
                keyOf={keyOf}
                header={<FilterChipRow options={categoryOptions} value={category} onChange={setCategory} />}
                renderItem={(e) => (
                    <EventRow event={e} onPress={() => navigation.navigate("AdminEventDetail", { eventId: e.eventId })} />
                )}
                emptyIcon="calendar-outline"
                emptyTitle={t.adminEvents.empty}
                loadFailed={t.adminEvents.loadFailed}
                squareSkeleton
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background, gap: Spacing.xs },
});
