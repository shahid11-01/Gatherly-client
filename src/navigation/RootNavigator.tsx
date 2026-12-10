import { useAuth } from "@/src/context/AuthContext";
import { useLanguage } from "@/src/context/LangaugeContext";
import { NavigationContainer } from "@react-navigation/native";
import { useEffect } from "react";
import AdminNavigator from "./AdminNavigator";
import AppNavigator from "./AppNavigator";
import AuthNavigator from "./AuthNavigator";

export default function RootNavigator() {
    const { isAuthenticated, initializing, user } = useAuth();
    const { ready, introDone, completeIntro } = useLanguage();

    // Anyone who has signed in (email, Google or Kakao) is past the first-launch intro.
    useEffect(() => {
        if (isAuthenticated && !introDone) completeIntro();
    }, [isAuthenticated, introDone, completeIntro]);

    // Wait for both the session and the saved language/intro flag, so the first screen
    // is already in the right language and logout never flashes the starter page.
    if (initializing || !ready) return null;

    // Admins get their own navigator (own tabs and layout) and never see the user tabs; normal users
    // never have the admin screens mounted, so they cannot navigate to them. The role comes from
    // /auth/user/me, so a role change on the server switches navigators on the next refreshUser().
    // Switching navigators unmounts the other one completely, so after logout (or an expired session)
    // the back button cannot return to a signed-in screen.
    const isAdmin = user?.role === "ADMIN";
    return (
        <NavigationContainer>
            {!isAuthenticated
                ? <AuthNavigator key="auth" />
                : isAdmin
                    ? <AdminNavigator key="admin" />
                    : <AppNavigator key="app" />}
        </NavigationContainer>
    );
}
