import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import type { CompositeNavigationProp, NavigatorScreenParams } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

//Navigation에서 사용하는 화면(Screen) 목록
//TypeScript가 화면 이름과 파라미터를 검사하기 위해 사용한다

//로그인 전 (AuthNavigator)
export type AuthStackParamList = {
    Splash: undefined;
    Onboarding: undefined;
    Language: undefined;
    Login: undefined;
    Register: undefined;
};

//하단 탭 (BottomTabNavigator)
export type MainTabParamList = {
    Home: undefined;
    MyEvents: undefined;
    Create: undefined;
    Profile: undefined;
};

//로그인 후 (AppNavigator)
export type AppStackParamList = {
    //optional: open a given tab, e.g. { screen: "MyEvents" }
    MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
    EventDetail: { eventId: number };
    //success page after creating an event (the Create form is not reachable with "back" from here)
    EventCreated: { eventId: number };
    HostedEventScreen: { eventId: number };
    ManageParticipantsScreen: { eventId: number };
    EditEvent: { eventId: number };
    EditProfileScreen: undefined;
    //고객지원 (문의)
    Support: undefined;
    NewInquiry: { eventId?: number; eventTitle?: string } | undefined;
    InquiryDetail: { inquiryId: number };
};

//관리자 하단 탭 (AdminTabNavigator)
export type AdminTabParamList = {
    AdminDashboard: undefined;
    AdminUsers: undefined;
    AdminEvents: undefined;
    AdminInquiries: undefined;
    AdminSettings: undefined;
};

//관리자 로그인 후 (AdminNavigator). ROLE_ADMIN 유저에게만 렌더링됩니다.
export type AdminStackParamList = {
    AdminTabs: undefined;
    AdminUserDetail: { userId: number };
    AdminEventDetail: { eventId: number };
    AdminInquiryDetail: { inquiryId: number };
};


//navigation prop of an admin tab screen (can switch tabs and open the admin stack screens)
export type AdminTabNavigation = CompositeNavigationProp<
    BottomTabNavigationProp<AdminTabParamList>,
    NativeStackNavigationProp<AdminStackParamList>
>;
export type AdminStackNavigation = NativeStackNavigationProp<AdminStackParamList>;
