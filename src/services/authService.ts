import api from "../api/axios";
import { AuthResponse, GoogleLoginRequest, KakaoLoginRequest, LoginRequest, SignupRequest, User } from "../types/auth";
import { getRefreshToken } from "../utils/tokenStorage";

// Token refresh lives in src/api/axios.ts (interceptor), not here.

//로그인
export async function login(data: LoginRequest): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>("/auth/signin", data);
    return response.data;
}

//회원가입 (backend answers with a plain success message)
export async function register(data: SignupRequest): Promise<void> {
    await api.post<string>("/auth/signup", data);
}

//구글 로그인
export async function googleLogin(data: GoogleLoginRequest): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>("/google/login", data);
    return response.data;
}

//카카오 로그인
export async function kakaoLogin(data: KakaoLoginRequest): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>("/kakao/login", data);
    return response.data;
}

//로그아웃: refresh token is sent in the body only (public endpoint, no Authorization header)
export async function logout(): Promise<void> {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) return;
    await api.post("/auth/logout", { refreshToken });
}

//현재 로그인한 사용자 조회
export async function getCurrentUser(): Promise<User> {
    const response = await api.get<User>("/auth/user/me");
    return response.data;
}
