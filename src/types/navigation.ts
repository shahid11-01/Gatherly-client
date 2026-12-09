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
    MainTabs: undefined;
    EventDetail: { eventId: number };
    HostedEventScreen: { eventId: number };
    ManageParticipantsScreen: { eventId: number };
    EditEvent: { eventId: number };
    EditProfileScreen: undefined;
    AdminDashboard: undefined;
};
