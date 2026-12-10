import { useNavigation } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AdminHeader from "@/src/components/admin/AdminHeader";
import PagedList from "@/src/components/admin/PagedList";
import { UserRow } from "@/src/components/admin/Rows";
import { ChipOption, FilterChipRow } from "@/src/components/ui/FilterChip";
import SearchBar from "@/src/components/ui/SearchBar";
import { useLanguage } from "@/src/context/LangaugeContext";
import { useForbiddenRecovery } from "@/src/hooks/useForbiddenRecovery";
import { usePagedList } from "@/src/hooks/usePagedList";
import * as adminService from "@/src/services/adminService";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";
import { AdminUser, ProviderFilter } from "@/src/types/admin";
import { AdminTabNavigation } from "@/src/types/navigation";
import { useDataChanged } from "@/src/utils/dataEvents";

const keyOf = (u: AdminUser) => u.userId;

export default function AdminUsersScreen() {
    const navigation = useNavigation<AdminTabNavigation>();
    const { t } = useLanguage();
    const recoverForbidden = useForbiddenRecovery();
    const [keyword, setKeyword] = useState("");
    const [provider, setProvider] = useState<ProviderFilter>("ALL");

    const fetchPage = useCallback(
        (page: number) => adminService.getUsers(page, provider, keyword, 15),
        [provider, keyword],
    );
    const list = usePagedList(fetchPage, keyOf);
    useEffect(() => { if (list.error) recoverForbidden(list.error); }, [list.error, recoverForbidden]);
    useDataChanged(["users"], list.silentReload);

    //Google and Kakao are brand names and stay untranslated
    const options: ChipOption<ProviderFilter>[] = [
        { value: "ALL", label: t.admin.all },
        { value: "LOCAL", label: t.admin.local },
        { value: "SOCIAL", label: t.admin.social },
        { value: "GOOGLE", label: "Google" },
        { value: "KAKAO", label: "Kakao" },
    ];

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <AdminHeader title={t.adminUsers.title} />
            <SearchBar placeholder={t.adminUsers.searchPlaceholder} onSearch={setKeyword} />
            <FilterChipRow options={options} value={provider} onChange={setProvider} />
            <PagedList
                list={list}
                keyOf={keyOf}
                renderItem={(u) => (
                    <UserRow user={u} onPress={() => navigation.navigate("AdminUserDetail", { userId: u.userId })} />
                )}
                emptyIcon="people-outline"
                emptyTitle={t.adminUsers.empty}
                loadFailed={t.adminUsers.loadFailed}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background, gap: Spacing.xs },
});
