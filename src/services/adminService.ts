import api from "../api/axios";
import {
    AdminDashboard, AdminEvent, AdminEventUpdateRequest, AdminUser, AdminUserDetail, AdminUserUpdateRequest,
    DeletePreview, EventStatusFilter, PageResponse, ProviderFilter,
} from "../types/admin";
import { EventCategory } from "../types/event";
import { Inquiry, InquiryCategory, InquiryStatus } from "../types/inquiry";
import {
    normalizeDashboard, normalizeDeletePreview, normalizeEvent, normalizeEventDetail, normalizeInquiry,
    normalizeInquiryDetail, normalizePage, normalizeUser, normalizeUserDetail,
} from "../utils/normalize";

// Every response is normalized (utils/normalize) so a missing field from an older backend can never crash a screen.

//관리자 대시보드 통계
export async function getDashboard(): Promise<AdminDashboard> {
    const response = await api.get<unknown>("/admin/dashboard");
    return normalizeDashboard(response.data);
}

//---- 유저 ----

//유저 목록 (provider 필터 + 검색 + 페이지네이션)
export async function getUsers(
    page = 0,
    provider: ProviderFilter = "ALL",
    keyword?: string,
    size = 10,
): Promise<PageResponse<AdminUser>> {
    const response = await api.get<unknown>(`/admin/users/${page}`, {
        params: {
            provider,
            size,
            ...(keyword ? { keyword } : {}),
        },
    });
    return normalizePage(response.data, normalizeUser);
}

export async function getUser(userId: number): Promise<AdminUserDetail> {
    const response = await api.get<unknown>(`/admin/users/${userId}/detail`);
    return normalizeUserDetail(response.data);
}

export async function updateUser(userId: number, body: AdminUserUpdateRequest): Promise<AdminUserDetail> {
    const response = await api.put<unknown>(`/admin/users/${userId}`, body);
    return normalizeUserDetail(response.data);
}

export async function getUserDeletePreview(userId: number): Promise<DeletePreview> {
    const response = await api.get<unknown>(`/admin/users/${userId}/delete-preview`);
    return normalizeDeletePreview(response.data);
}

export async function deleteUser(userId: number): Promise<void> {
    await api.delete(`/admin/users/${userId}`);
}

//---- 이벤트 ----

export async function getEvents(
    page = 0,
    filters: { keyword?: string; category?: EventCategory | null; status?: EventStatusFilter } = {},
    size = 10,
): Promise<PageResponse<AdminEvent>> {
    const response = await api.get<unknown>(`/admin/events/${page}`, {
        params: {
            size,
            status: filters.status ?? "ALL",
            ...(filters.keyword ? { keyword: filters.keyword } : {}),
            ...(filters.category ? { category: filters.category } : {}),
        },
    });
    return normalizePage(response.data, normalizeEvent);
}

export async function getEvent(eventId: number): Promise<AdminEvent> {
    const response = await api.get<unknown>(`/admin/events/${eventId}/detail`);
    return normalizeEventDetail(response.data);
}

export async function updateEvent(eventId: number, body: AdminEventUpdateRequest): Promise<AdminEvent> {
    const response = await api.put<unknown>(`/admin/events/${eventId}`, body);
    return normalizeEventDetail(response.data);
}

export async function getEventDeletePreview(eventId: number): Promise<DeletePreview> {
    const response = await api.get<unknown>(`/admin/events/${eventId}/delete-preview`);
    return normalizeDeletePreview(response.data);
}

export async function deleteEvent(eventId: number): Promise<void> {
    await api.delete(`/admin/events/${eventId}`);
}

//---- 문의 ----

export async function getInquiries(
    page = 0,
    filters: { keyword?: string; status?: InquiryStatus | null; category?: InquiryCategory | null } = {},
    size = 10,
): Promise<PageResponse<Inquiry>> {
    const response = await api.get<unknown>(`/admin/inquiries/${page}`, {
        params: {
            size,
            ...(filters.keyword ? { keyword: filters.keyword } : {}),
            ...(filters.status ? { status: filters.status } : {}),
            ...(filters.category ? { category: filters.category } : {}),
        },
    });
    return normalizePage(response.data, normalizeInquiry);
}

export async function getInquiry(inquiryId: number): Promise<Inquiry> {
    const response = await api.get<unknown>(`/admin/inquiries/${inquiryId}/detail`);
    return normalizeInquiryDetail(response.data);
}

export async function replyInquiry(inquiryId: number, reply: string, status?: InquiryStatus): Promise<Inquiry> {
    const response = await api.patch<unknown>(`/admin/inquiries/${inquiryId}/reply`, { reply, status });
    return normalizeInquiryDetail(response.data);
}

export async function changeInquiryStatus(inquiryId: number, status: InquiryStatus): Promise<Inquiry> {
    const response = await api.patch<unknown>(`/admin/inquiries/${inquiryId}/status`, { status });
    return normalizeInquiryDetail(response.data);
}

export async function deleteInquiry(inquiryId: number): Promise<void> {
    await api.delete(`/admin/inquiries/${inquiryId}`);
}
