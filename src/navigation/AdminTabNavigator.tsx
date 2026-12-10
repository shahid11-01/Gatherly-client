import ScreenErrorBoundary from "@/src/components/ui/ScreenErrorBoundary";
import { Ionicons } from "@expo/vector-icons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useLanguage } from "@/src/context/LangaugeContext";
import AdminDashboardScreen from "@/src/screens/admin/AdminDashboardScreen";
import AdminEventsScreen from "@/src/screens/admin/AdminEventsScreen";
import AdminInquiriesScreen from "@/src/screens/admin/AdminInquiriesScreen";
import AdminSettingsScreen from "@/src/screens/admin/AdminSettingsScreen";
import AdminUsersScreen from "@/src/screens/admin/AdminUsersScreen";
import { Colors } from "@/src/theme/colors";
import { AdminTabParamList } from "@/src/types/navigation";

const Tab = createBottomTabNavigator<AdminTabParamList>();

type IconName = keyof typeof Ionicons.glyphMap;

function icon(outline: IconName, filled: IconName) {
    function TabIcon({ color, size, focused }: { color: string; size: number; focused: boolean }) {
        return <Ionicons name={focused ? filled : outline} size={size} color={color} />;
    }
    return TabIcon;
}

//관리자 전용 하단 탭 (일반 유저 탭과 완전히 분리)
export default function AdminTabNavigator() {
    const insets = useSafeAreaInsets();
    const { t } = useLanguage();

    return (
        <Tab.Navigator
            screenLayout={({ children }) => <ScreenErrorBoundary>{children}</ScreenErrorBoundary>}
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: Colors.light.primary,
                tabBarInactiveTintColor: Colors.light.muted,
                tabBarStyle: {
                    height: 60 + insets.bottom,
                    paddingBottom: insets.bottom + 4,
                    paddingTop: 8,
                    backgroundColor: Colors.light.surface,
                    borderTopColor: Colors.light.border,
                },
                tabBarLabelStyle: { fontSize: 11, marginTop: 2 },
            }}
        >
            <Tab.Screen name="AdminDashboard" component={AdminDashboardScreen}
                options={{ tabBarLabel: t.adminTabs.dashboard, tabBarIcon: icon("grid-outline", "grid") }} />
            <Tab.Screen name="AdminUsers" component={AdminUsersScreen}
                options={{ tabBarLabel: t.adminTabs.users, tabBarIcon: icon("people-outline", "people") }} />
            <Tab.Screen name="AdminEvents" component={AdminEventsScreen}
                options={{ tabBarLabel: t.adminTabs.events, tabBarIcon: icon("calendar-outline", "calendar") }} />
            <Tab.Screen name="AdminInquiries" component={AdminInquiriesScreen}
                options={{ tabBarLabel: t.adminTabs.inquiries, tabBarIcon: icon("chatbubbles-outline", "chatbubbles") }} />
            <Tab.Screen name="AdminSettings" component={AdminSettingsScreen}
                options={{ tabBarLabel: t.adminTabs.settings, tabBarIcon: icon("settings-outline", "settings") }} />
        </Tab.Navigator>
    );
}
