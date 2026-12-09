// 인증(Auth) 관련 화면을 관리하는 Navigator
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { useAuth } from "@/src/context/AuthContext";
import { AuthStackParamList } from "@/src/types/navigation";
import LanguageScreen from "../screens/auth/LanguageScreen";
import LoginScreen from "../screens/auth/LoginScreen";
import OnboardingScreen from "../screens/auth/OnboardingScreen";
import RegisterScreen from "../screens/auth/RegisterScreen";
import SplashScreen from "../screens/auth/SplashScreen";

const Stack = createNativeStackNavigator<AuthStackParamList>();

//로그인 안 되는 상태
export default function AuthNavigator() {
    const { sessionExpired } = useAuth();

    return (
        <Stack.Navigator
            // after an expired session, skip the intro and show Login directly
            initialRouteName={sessionExpired ? "Login" : "Splash"}
            screenOptions={{ headerShown: false }}
        >
            <Stack.Screen name="Splash" component={SplashScreen} />
            <Stack.Screen name="Onboarding" component={OnboardingScreen} />
            <Stack.Screen name="Language" component={LanguageScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
        </Stack.Navigator>
    );
}
