//관리자 페이지 타입 (dto/admin/*)
import { Provider, Role } from "./auth";

export type { Provider, Role };

//유저 목록 필터 (SOCIAL = GOOGLE + KAKAO), matches Enum/ProviderFilter
export type ProviderFilter = "ALL" | "LOCAL" | "SOCIAL" | "GOOGLE" | "KAKAO";

//AdminDashboardResponse
export interface AdminDashboard {
    totalUsers: number;
    localUsers: number;
    socialUsers: number;
    googleUsers: number;
    kakaoUsers: number;
    newUsersToday: number;
    newUsersThisWeek: number;

    totalEvents: number;
    upcomingEvents: number;

    pendingRequests: number;
    approvedRequests: number;
    rejectedRequests: number;
}

//AdminUserResponse
export interface AdminUser {
    userId: number;
    userName: string;
    email: string;
    userPhone: string | null;
    profileImageUrl: string | null;
    provider: Provider;
    role: Role;
    createdAt: string | null;
}

//PageResponse<T>
export interface PageResponse<T> {
    content: T[];
    page: number;       //0부터 시작
    size: number;
    total: number;
    totalPages: number;
    first: boolean;
    last: boolean;
}
