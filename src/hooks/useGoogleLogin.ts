import { getErrorMessage, logError } from "@/src/api/errors";
import { GOOGLE_WEB_CLIENT_ID } from "@/src/constants/app";
import { useAuth } from "@/src/context/AuthContext";
import { useLanguage } from "@/src/context/LangaugeContext";
import { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } from "@react-native-google-signin/google-signin";

// The web client ID is a public OAuth identifier (it ships in every build), not a secret.
// It must be the WEB-type client; the Android client is matched by package name + SHA-1 on Google's side.
GoogleSignin.configure({
    webClientId: GOOGLE_WEB_CLIENT_ID,
    offlineAccess: false,
});

export function useGoogleLogin() {
    const { googleLogin } = useAuth();
    const { t } = useLanguage();

    const signInWithGoogle = async () => {
        try {
            await GoogleSignin.hasPlayServices();
            await GoogleSignin.signOut(); //캐시를 지우기
            const response = await GoogleSignin.signIn();
            // v16 resolves (does not throw) when the user closes the account picker
            if (!isSuccessResponse(response)) return;
            const idToken = response.data.idToken;
            if (!idToken) {
                // happens when webClientId is missing or not a Web client of the same Cloud project
                throw new Error("Google returned no ID token (check webClientId)");
            }
            await googleLogin(idToken); //백앤드로 id token 보내기
        } catch (e) {
            if (isErrorWithCode(e) && e.code === statusCodes.SIGN_IN_CANCELLED) return;
            // DEVELOPER_ERROR (code 10) = package name / SHA-1 not registered for an Android OAuth client
            logError("Google sign-in", e);
            alert(getErrorMessage(e, t, t.googleLoginFailed));
        }
    };
    return { signInWithGoogle };
}
