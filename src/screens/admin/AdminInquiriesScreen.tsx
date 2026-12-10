import { useNavigation } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AdminHeader from "@/src/components/admin/AdminHeader";
import PagedList from "@/src/components/admin/PagedList";
import { InquiryRow } from "@/src/components/admin/Rows";
import { ChipOption, FilterChipRow } from "@/src/components/ui/FilterChip";
import SearchBar from "@/src/components/ui/SearchBar";
import { useLanguage } from "@/src/context/LangaugeContext";
import { useForbiddenRecovery } from "@/src/hooks/useForbiddenRecovery";
import { usePagedList } from "@/src/hooks/usePagedList";
import * as adminService from "@/src/services/adminService";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";
import { AdminTabNavigation } from "@/src/types/navigation";
import { Inquiry, INQUIRY_CATEGORIES, INQUIRY_STATUSES, InquiryCategory, InquiryStatus } from "@/src/types/inquiry";
import { useDataChanged } from "@/src/utils/dataEvents";

const keyOf = (i: Inquiry) => i.inquiryId;

export default function AdminInquiriesScreen() {
    const navigation = useNavigation<AdminTabNavigation>();
    const { t } = useLanguage();
    const recoverForbidden = useForbiddenRecovery();
    const [keyword, setKeyword] = useState("");
    const [status, setStatus] = useState<InquiryStatus | null>(null);
    const [category, setCategory] = useState<InquiryCategory | null>(null);

    const fetchPage = useCallback(
        (page: number) => adminService.getInquiries(page, { keyword, status, category }, 15),
        [keyword, status, category],
    );
    const list = usePagedList(fetchPage, keyOf);
    useEffect(() => { if (list.error) recoverForbidden(list.error); }, [list.error, recoverForbidden]);
    //deleting a user removes their inquiries; deleting an event unlinks inquiries
    useDataChanged(["inquiries", "users", "events"], list.silentReload);

    const statusOptions: ChipOption<InquiryStatus | null>[] = [
        { value: null, label: t.adminInquiries.allStatuses },
        ...INQUIRY_STATUSES.map((s) => ({ value: s, label: t.inquiry.status[s] })),
    ];
    const categoryOptions: ChipOption<InquiryCategory | null>[] = [
        { value: null, label: t.adminInquiries.allCategories },
        ...INQUIRY_CATEGORIES.map((c) => ({ value: c, label: t.inquiry.category[c] })),
    ];

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <AdminHeader title={t.adminInquiries.title} />
            <SearchBar placeholder={t.adminInquiries.searchPlaceholder} onSearch={setKeyword} />
            <FilterChipRow options={statusOptions} value={status} onChange={setStatus} />
            <PagedList
                list={list}
                keyOf={keyOf}
                header={<FilterChipRow options={categoryOptions} value={category} onChange={setCategory} />}
                renderItem={(i) => (
                    <InquiryRow inquiry={i}
                        onPress={() => navigation.navigate("AdminInquiryDetail", { inquiryId: i.inquiryId })} />
                )}
                emptyIcon="chatbubbles-outline"
                emptyTitle={t.adminInquiries.empty}
                loadFailed={t.adminInquiries.loadFailed}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background, gap: Spacing.xs },
});
