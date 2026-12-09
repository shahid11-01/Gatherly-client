import { createNativeStackNavigator } from "@react-navigation/native-stack";

import AdminDashboardScreen from "@/src/screens/admin/AdminDashboardScreen";
import EditEventScreen from "@/src/screens/event/EditEventScreen";
import EventDetailScreen from "@/src/screens/event/EventDetailScreen";
import EditProfileScreen from "@/src/screens/main/EditProfileScreen";
import HostedEventScreen from "@/src/screens/main/HostedEventScreen";
import ManageParticipantsScreen from "@/src/screens/main/ManageParticipantsScreen";
import { AppStackParamList } from "@/src/types/navigation";
import BottomTabNavigator from "./BottomTabNavigator";

const Stack = createNativeStackNavigator<AppStackParamList>();

// 로그인 이후 화면
export default function AppNavigator() {
    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="MainTabs" component={BottomTabNavigator} />
            <Stack.Screen name="EventDetail" component={EventDetailScreen} />
            <Stack.Screen name="EditEvent" component={EditEventScreen} />
            <Stack.Screen name="HostedEventScreen" component={HostedEventScreen} />
            <Stack.Screen name="ManageParticipantsScreen" component={ManageParticipantsScreen} />
            <Stack.Screen name="EditProfileScreen" component={EditProfileScreen} />
            {/* 관리자 전용 화면 (서버에서도 ROLE_ADMIN 검사) */}
            <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
        </Stack.Navigator>
    );
}
