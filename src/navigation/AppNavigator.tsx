import { createNativeStackNavigator } from "@react-navigation/native-stack";

import EditEventScreen from "@/src/screens/event/EditEventScreen";
import EventCreatedScreen from "@/src/screens/event/EventCreatedScreen";
import EventDetailScreen from "@/src/screens/event/EventDetailScreen";
import EditProfileScreen from "@/src/screens/main/EditProfileScreen";
import HostedEventScreen from "@/src/screens/main/HostedEventScreen";
import ManageParticipantsScreen from "@/src/screens/main/ManageParticipantsScreen";
import InquiryDetailScreen from "@/src/screens/support/InquiryDetailScreen";
import NewInquiryScreen from "@/src/screens/support/NewInquiryScreen";
import SupportScreen from "@/src/screens/support/SupportScreen";
import { AppStackParamList } from "@/src/types/navigation";
import BottomTabNavigator from "./BottomTabNavigator";

const Stack = createNativeStackNavigator<AppStackParamList>();

// 로그인 이후 화면 (일반 유저). 관리자 화면은 여기에 없습니다 (AdminNavigator 참고).
export default function AppNavigator() {
    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="MainTabs" component={BottomTabNavigator} />
            <Stack.Screen name="EventDetail" component={EventDetailScreen} />
            {/* no swipe-back: the only ways out are its "My Events" / "Home" buttons (or hardware back -> Home) */}
            <Stack.Screen name="EventCreated" component={EventCreatedScreen} options={{ gestureEnabled: false }} />
            <Stack.Screen name="EditEvent" component={EditEventScreen} />
            <Stack.Screen name="HostedEventScreen" component={HostedEventScreen} />
            <Stack.Screen name="ManageParticipantsScreen" component={ManageParticipantsScreen} />
            <Stack.Screen name="EditProfileScreen" component={EditProfileScreen} />
            <Stack.Screen name="Support" component={SupportScreen} />
            <Stack.Screen name="NewInquiry" component={NewInquiryScreen} />
            <Stack.Screen name="InquiryDetail" component={InquiryDetailScreen} />
        </Stack.Navigator>
    );
}
