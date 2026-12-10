import { createNativeStackNavigator } from "@react-navigation/native-stack";

import AdminEventDetailScreen from "@/src/screens/admin/AdminEventDetailScreen";
import AdminInquiryDetailScreen from "@/src/screens/admin/AdminInquiryDetailScreen";
import AdminUserDetailScreen from "@/src/screens/admin/AdminUserDetailScreen";
import { AdminStackParamList } from "@/src/types/navigation";
import ScreenErrorBoundary from "@/src/components/ui/ScreenErrorBoundary";
import AdminTabNavigator from "./AdminTabNavigator";

const Stack = createNativeStackNavigator<AdminStackParamList>();

//관리자 로그인 후 화면. RootNavigator 가 role === "ADMIN" 일 때만 렌더링하므로
//일반 유저는 이 화면들로 이동할 수 없습니다 (서버도 /api/admin/** 에서 ROLE_ADMIN 확인).
export default function AdminNavigator() {
    return (
        <Stack.Navigator
            screenOptions={{ headerShown: false }}
            //a render error in one screen shows a retry message instead of crashing the app
            screenLayout={({ children }) => <ScreenErrorBoundary>{children}</ScreenErrorBoundary>}
        >
            <Stack.Screen name="AdminTabs" component={AdminTabNavigator} />
            <Stack.Screen name="AdminUserDetail" component={AdminUserDetailScreen} />
            <Stack.Screen name="AdminEventDetail" component={AdminEventDetailScreen} />
            <Stack.Screen name="AdminInquiryDetail" component={AdminInquiryDetailScreen} />
        </Stack.Navigator>
    );
}
