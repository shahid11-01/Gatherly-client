// Mirrors the Spring Boot DTOs in Gatherly/src/main/java/com/social/gatherly/dto

export type Provider = "LOCAL" | "GOOGLE" | "KAKAO";
export type Role = "USER" | "ADMIN";

//로그인 응답 (AuthResponseDto)
export interface AuthResponse {
    accessToken: string;
    refreshToken: string;
    message: string;
}

//로그인 요청 (LoginRequestDto)
export interface LoginRequest {
    email: string;
    password: string;
}

//회원가입 요청 (SignUpRequestDto)
export interface SignupRequest {
    userName: string;
    email: string;
    userPhone: string;
    password: string;
}

//사용자 (UserResponseDto)
export interface User {
    userId: number;
    userName: string;
    email: string;
    userPhone: string | null;
    profileImageUrl: string | null;
    provider: Provider;
    role: Role;
}

//회원 정보 수정 (UpdateUserRequest)
export interface UpdateUserRequest {
    userName: string;
    userPhone: string;
    email: string;
}

//회원 정보 수정 응답 (UpdateUserResponse). The tokens are only present when the email changed:
//the JWT subject is the email, so the old tokens no longer identify the user.
export interface UpdateUserResponse {
    user: User;
    accessToken: string | null;
    refreshToken: string | null;
}

//비밀번호 변경 (ChangePasswordRequest)
export interface ChangePasswordRequest {
    currentPassword: string;
    newPassword: string;
}

//google 요청
export interface GoogleLoginRequest {
    idToken: string;
}

//kakao 요청
export interface KakaoLoginRequest {
    accessToken: string;
}
