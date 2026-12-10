//관리자 페이지 타입 (dto/admin/*)
import { Provider, Role } from "./auth";
import { EventCategory, EventImageResponse } from "./event";
import { Inquiry } from "./inquiry";

export type { Provider, Role };

//유저 목록 필터 (SOCIAL = GOOGLE + KAKAO), matches Enum/ProviderFilter
export type ProviderFilter = "ALL" | "LOCAL" | "SOCIAL" | "GOOGLE" | "KAKAO";

//이벤트 상태 (시작/종료일로 계산), matches Enum/EventStatusFilter
export type EventStatusFilter = "ALL" | "UPCOMING" | "ONGOING" | "ENDED";
export type EventStatus = Exclude<EventStatusFilter, "ALL">;

export interface CategoryCount {
    category: EventCategory;
    count: number;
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

//AdminUserDetailResponse
export interface AdminUserDetail extends AdminUser {
    modifiedAt: string | null;
    hostedEvents: number;
    participations: number;
    inquiries: number;
}

//AdminUserUpdateRequest
export interface AdminUserUpdateRequest {
    userName: string;
    email: string;
    userPhone: string | null;
    role: Role;
}

//AdminEventResponse
export interface AdminEvent {
    eventId: number;
    title: string;
    description: string;
    category: EventCategory;
    startDate: string;
    endDate: string;
    createdAt: string | null;
    maxParticipants: number;
    status: EventStatus;
    hostId: number | null;
    hostName: string | null;
    hostEmail: string | null;
    thumbnailUrl: string | null;
    images: EventImageResponse[];
    approvedCount: number;
    pendingCount: number;
    rejectedCount: number;
}

//AdminEventUpdateRequest (dates are local "yyyy-MM-ddTHH:mm:ss")
export interface AdminEventUpdateRequest {
    title: string;
    description: string;
    category: EventCategory;
    startDate: string;
    endDate: string;
    maxParticipants: number;
}

//DeletePreviewResponse
export interface DeletePreview {
    target: "USER" | "EVENT";
    id: number;
    name: string | null;
    events: number;
    images: number;
    profileImage: boolean;
    participants: number;
    inquiries: number;
    detachedInquiries: number;
}

//AdminDashboardResponse
export interface AdminDashboard {
    totalUsers: number;
    localUsers: number;
    socialUsers: number;
    googleUsers: number;
    kakaoUsers: number;
    newUsersToday: number;
    newUsersThisWeek: number;
    newUsers30Days: number;

    totalEvents: number;
    upcomingEvents: number;
    newEvents7Days: number;
    newEvents30Days: number;

    pendingRequests: number;
    approvedRequests: number;
    rejectedRequests: number;

    openInquiries: number;
    inProgressInquiries: number;
    resolvedInquiries: number;

    eventsPerCategory: CategoryCount[];
    latestUsers: AdminUser[];
    latestEvents: AdminEvent[];
    latestInquiries: Inquiry[];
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
