import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useCallback, useRef } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AdminHeader from "@/src/components/admin/AdminHeader";
import PagedList from "@/src/components/admin/PagedList";
import { InquiryRow } from "@/src/components/admin/Rows";
import { useLanguage } from "@/src/context/LangaugeContext";
import { usePagedList } from "@/src/hooks/usePagedList";
import * as inquiryService from "@/src/services/inquiryService";
import { Colors } from "@/src/theme/colors";
import { Radius } from "@/src/theme/radius";
import { Spacing } from "@/src/theme/spacing";
import { Inquiry } from "@/src/types/inquiry";
import { AppStackParamList } from "@/src/types/navigation";
import { useDataChanged } from "@/src/utils/dataEvents";

const keyOf = (i: Inquiry) => i.inquiryId;
const fetchPage = (page: number) => inquiryService.getMyInquiries(page, 15);

//"My inquiries" list for normal users (opened from Profile > Contact support)
export default function SupportScreen() {
    const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
    const { t } = useLanguage();
    const list = usePagedList(fetchPage, keyOf);
    const { silentReload } = list;
    useDataChanged(["myInquiries"], silentReload);

    //an admin reply may have arrived while the user was elsewhere
    const firstFocus = useRef(true);
    useFocusEffect(useCallback(() => {
        if (firstFocus.current) {
            firstFocus.current = false;
            return;
        }
        silentReload();
    }, [silentReload]));

    const newInquiry = (
        <TouchableOpacity style={styles.newBtn} onPress={() => navigation.navigate("NewInquiry")} accessibilityRole="button">
            <Ionicons name="add" size={20} color={Colors.light.white} />
            <Text style={styles.newText}>{t.support.newInquiry}</Text>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
            <AdminHeader title={t.support.title} subtitle={t.support.myInquiries} back />
            <PagedList
                list={list}
                keyOf={keyOf}
                renderItem={(i) => (
                    <InquiryRow inquiry={i} showUser={false}
                        onPress={() => navigation.navigate("InquiryDetail", { inquiryId: i.inquiryId })} />
                )}
                emptyIcon="chatbubbles-outline"
                emptyTitle={t.support.empty}
                emptySubtitle={t.support.emptyHint}
                loadFailed={t.support.loadFailed}
            />
            <View style={styles.bottom}>{newInquiry}</View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background },
    bottom: { padding: Spacing.lg, paddingTop: Spacing.sm },
    newBtn: {
        flexDirection: "row", gap: Spacing.sm, justifyContent: "center", alignItems: "center",
        backgroundColor: Colors.light.primary, borderRadius: Radius.md, minHeight: 52,
    },
    newText: { color: Colors.light.white, fontWeight: "700", fontSize: 16 },
});
