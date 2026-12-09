import { setSessionExpiredHandler } from "@/src/api/axios";
import { getStatus, logError } from "@/src/api/errors";
import * as authService from "@/src/services/authService";
import { AuthResponse, User } from "@/src/types/auth";
import { getAccessToken, getRefreshToken, removeTokens, saveTokens } from "@/src/utils/tokenStorage";
import {
    createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState,
} from "react";

interface AuthContextType {
    isAuthenticated: boolean;
    user: User | null;
    loading: boolean;
    initializing: boolean;
    //true after the session ended because the refresh token was rejected (go straight to Login)
    sessionExpired: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (userName: string, email: string, userPhone: string, password: string) => Promise<void>;
    googleLogin: (idToken: string) => Promise<void>;
    kakaoLogin: (accessToken: string) => Promise<void>;
    logout: () => Promise<void>;
    restoreSession: () => Promise<void>;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [loading, setLoading] = useState(false);
    const [initializing, setInitializing] = useState(true);
    const [sessionExpired, setSessionExpired] = useState(false);

    const clearSession = useCallback(() => {
        setUser(null);
        setIsAuthenticated(false);
    }, []);

    // The axios interceptor calls this once when a refresh fails (tokens are already removed).
    useEffect(() => {
        setSessionExpiredHandler(() => {
            setSessionExpired(true);
            clearSession();
        });
        return () => setSessionExpiredHandler(null);
    }, [clearSession]);

    const restoreSession = useCallback(async () => {
        try {
            setInitializing(true);
            const accessToken = await getAccessToken();
            const refreshToken = await getRefreshToken();
            if (!accessToken || !refreshToken) {
                clearSession();
                return;
            }
            setUser(await authService.getCurrentUser());
            setIsAuthenticated(true);
        } catch (error) {
            logError("restoreSession", error);
            // Keep the tokens when the server was unreachable, so the next launch can retry.
            if (getStatus(error) !== undefined) await removeTokens();
            clearSession();
        } finally {
            setInitializing(false);
        }
    }, [clearSession]);

    useEffect(() => { restoreSession(); }, [restoreSession]);

    // Shared by email, Google and Kakao login.
    const completeLogin = useCallback(async (request: () => Promise<AuthResponse>, context: string) => {
        try {
            setLoading(true);
            const response = await request();
            await saveTokens(response.accessToken, response.refreshToken);
            setUser(await authService.getCurrentUser());
            setSessionExpired(false);
            setIsAuthenticated(true);
        } catch (error) {
            logError(context, error);
            await removeTokens();
            throw error;
        } finally {
            setLoading(false);
        }
    }, []);

    const login = useCallback(
        (email: string, password: string) => completeLogin(() => authService.login({ email, password }), "login"),
        [completeLogin],
    );

    const googleLogin = useCallback(
        (idToken: string) => completeLogin(() => authService.googleLogin({ idToken }), "googleLogin"),
        [completeLogin],
    );

    const kakaoLogin = useCallback(
        (accessToken: string) => completeLogin(() => authService.kakaoLogin({ accessToken }), "kakaoLogin"),
        [completeLogin],
    );

    const register = useCallback(async (userName: string, email: string, userPhone: string, password: string) => {
        try {
            setLoading(true);
            await authService.register({ userName, email, userPhone, password });
        } catch (error) {
            logError("register", error);
            throw error;
        } finally {
            setLoading(false);
        }
    }, []);

    const logout = useCallback(async () => {
        try {
            setLoading(true);
            await authService.logout();
        } catch (error) {
            logError("logout", error);
        } finally {
            await removeTokens();
            clearSession();
            setLoading(false);
        }
    }, [clearSession]);

    const refreshUser = useCallback(async () => {
        try {
            setUser(await authService.getCurrentUser());
        } catch (error) {
            logError("refreshUser", error);
        }
    }, []);

    const value = useMemo<AuthContextType>(() => ({
        user, loading, initializing, isAuthenticated, sessionExpired,
        login, googleLogin, kakaoLogin, register, logout, restoreSession, refreshUser,
    }), [
        user, loading, initializing, isAuthenticated, sessionExpired,
        login, googleLogin, kakaoLogin, register, logout, restoreSession, refreshUser,
    ]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error("useAuth must be used inside AuthProvider.");
    return context;
}
