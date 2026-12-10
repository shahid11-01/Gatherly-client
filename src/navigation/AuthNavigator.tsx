// 인증(Auth) 관련 화면을 관리하는 Navigator
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { useAuth } from "@/src/context/AuthContext";
import { useLanguage } from "@/src/context/LangaugeContext";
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
    const { introDone } = useLanguage();

    // Splash -> Onboarding -> Language runs only on the very first launch.
    // After that (logout, expired session, app restart) the user lands on Login.
    const showIntro = !introDone && !sessionExpired;

    return (
        <Stack.Navigator
            initialRouteName={showIntro ? "Splash" : "Login"}
            screenOptions={{ headerShown: false }}
        >
            {showIntro && (
                <>
                    <Stack.Screen name="Splash" component={SplashScreen} />
                    <Stack.Screen name="Onboarding" component={OnboardingScreen} />
                    <Stack.Screen name="Language" component={LanguageScreen} />
                </>
            )}
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
        </Stack.Navigator>
    );
}
