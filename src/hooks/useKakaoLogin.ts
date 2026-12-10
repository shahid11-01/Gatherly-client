import { getErrorMessage, logError } from "@/src/api/errors";
import { useAuth } from "@/src/context/AuthContext";
import { useLanguage } from "@/src/context/LangaugeContext";
import { login as kakaoSdkLogin } from "@react-native-seoul/kakao-login";

// @react-native-seoul/kakao-login 5.x rejects every Android error with code "RNKakaoLogins",
// so a user cancel can only be told apart by the Kakao SDK message ("user cancelled", "Cancelled", ...).
function isKakaoCancel(e: unknown): boolean {
    const err = e as { code?: string; message?: string } | null;
    if (err?.code === "E_CANCELLED_OPERATION") return true; // iOS
    return typeof err?.message === "string" && /cancel/i.test(err.message);
}

export function useKakaoLogin() {
    const { kakaoLogin } = useAuth();
    const { t } = useLanguage();

    const signInWithKakao = async () => {
        try {
            const token = await kakaoSdkLogin();
            if (token.accessToken) {
                await kakaoLogin(token.accessToken); //authService -> backend
            }
        } catch (e) {
            // user closed the Kakao login sheet
            if (isKakaoCancel(e)) return;
            // "Android keyHash validation failed" = key hash not registered on developers.kakao.com
            logError("Kakao sign-in", e);
            alert(getErrorMessage(e, t, t.kakaoLoginFailed));
        }
    };
    return { signInWithKakao };
}
