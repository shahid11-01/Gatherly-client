// Response normalizers for the admin / inquiry APIs.
// The screens assume complete objects (arrays to .map(), numbers to add up). A backend that is older than
// the client (missing fields), a proxy error page, or a partially null row must never crash a render, so
// every response goes through these functions: arrays default to [], numbers to 0, enums to a safe value.
import {
    AdminDashboard, AdminEvent, AdminUser, AdminUserDetail, CategoryCount, DeletePreview, EventStatus, PageResponse,
    Provider, Role,
} from "../types/admin";
import { EventCategory, EventImageResponse } from "../types/event";
import { Inquiry, InquiryCategory, InquiryStatus } from "../types/inquiry";

type Raw = Record<string, unknown>;

//thrown when the body is not a JSON object at all (HTML error page, plain string, ...)
export class MalformedResponseError extends Error {}

function obj(value: unknown): Raw {
    if (value && typeof value === "object" && !Array.isArray(value)) return value as Raw;
    throw new MalformedResponseError("Unexpected response from the server");
}

function asObj(value: unknown): Raw | null {
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Raw) : null;
}

export function arr(value: unknown): unknown[] {
    return Array.isArray(value) ? value : [];
}

export function num(value: unknown, fallback = 0): number {
    return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function str(value: unknown, fallback = ""): string {
    return typeof value === "string" ? value : fallback;
}

function strOrNull(value: unknown): string | null {
    return typeof value === "string" ? value : null;
}

function bool(value: unknown, fallback = false): boolean {
    return typeof value === "boolean" ? value : fallback;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
    return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

//maps a list, dropping rows that are not objects (a null row must not break the whole list)
function list<T>(value: unknown, mapItem: (raw: Raw) => T): T[] {
    return arr(value).map(asObj).filter((r): r is Raw => r !== null).map(mapItem);
}

const PROVIDERS = ["LOCAL", "GOOGLE", "KAKAO"] as const satisfies readonly Provider[];
const ROLES = ["USER", "ADMIN"] as const satisfies readonly Role[];
const CATEGORIES = [
    "MUSIC", "SPORTS", "OUTDOOR", "TECH", "FOOD_AND_DRINK", "ARTS", "GAMING", "COOKING", "EDUCATION", "OTHER",
] as const satisfies readonly EventCategory[];
const EVENT_STATUSES = ["UPCOMING", "ONGOING", "ENDED"] as const satisfies readonly EventStatus[];
const INQUIRY_CATEGORIES = ["EVENT", "ACCOUNT", "BUG", "OTHER"] as const satisfies readonly InquiryCategory[];
const INQUIRY_STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED"] as const satisfies readonly InquiryStatus[];

//same rule as the backend (AdminEventResponse.statusOf), used when the field is missing
function statusFromDates(start: string, end: string): EventStatus {
    const now = Date.now();
    const s = new Date(start).getTime();
    const e = new Date(end).getTime();
    if (Number.isFinite(s) && s > now) return "UPCOMING";
    if (Number.isFinite(e) && e < now) return "ENDED";
    return "ONGOING";
}

export function normalizeUser(r: Raw): AdminUser {
    return {
        userId: num(r.userId),
        userName: str(r.userName).trim(),
        email: str(r.email).trim(),
        userPhone: strOrNull(r.userPhone),
        profileImageUrl: strOrNull(r.profileImageUrl),
        provider: oneOf(r.provider, PROVIDERS, "LOCAL"),
        role: oneOf(r.role, ROLES, "USER"),
        createdAt: strOrNull(r.createdAt),
    };
}

export function normalizeUserDetail(value: unknown): AdminUserDetail {
    const r = obj(value);
    return {
        ...normalizeUser(r),
        modifiedAt: strOrNull(r.modifiedAt),
        hostedEvents: num(r.hostedEvents),
        participations: num(r.participations),
        inquiries: num(r.inquiries),
    };
}

function normalizeImage(r: Raw): EventImageResponse {
    return { id: num(r.id), url: str(r.url), displayUrl: strOrNull(r.displayUrl), thumbnailUrl: strOrNull(r.thumbnailUrl) };
}

export function normalizeEvent(r: Raw): AdminEvent {
    const startDate = str(r.startDate);
    const endDate = str(r.endDate);
    const images = list(r.images, normalizeImage).filter((i) => i.url);
    return {
        eventId: num(r.eventId),
        title: str(r.title).trim(),
        description: str(r.description),
        category: oneOf(r.category, CATEGORIES, "OTHER"),
        startDate,
        endDate,
        createdAt: strOrNull(r.createdAt),
        maxParticipants: num(r.maxParticipants, 1),
        status: oneOf(r.status, EVENT_STATUSES, statusFromDates(startDate, endDate)),
        hostId: typeof r.hostId === "number" ? r.hostId : null,
        hostName: strOrNull(r.hostName),
        hostEmail: strOrNull(r.hostEmail),
        thumbnailUrl: strOrNull(r.thumbnailUrl) ?? images[0]?.url ?? null,
        images,
        approvedCount: num(r.approvedCount),
        pendingCount: num(r.pendingCount),
        rejectedCount: num(r.rejectedCount),
    };
}

export function normalizeEventDetail(value: unknown): AdminEvent {
    return normalizeEvent(obj(value));
}

export function normalizeInquiry(r: Raw): Inquiry {
    return {
        inquiryId: num(r.inquiryId),
        category: oneOf(r.category, INQUIRY_CATEGORIES, "OTHER"),
        subject: str(r.subject),
        message: str(r.message),
        status: oneOf(r.status, INQUIRY_STATUSES, "OPEN"),
        adminReply: strOrNull(r.adminReply),
        repliedAt: strOrNull(r.repliedAt),
        createdAt: str(r.createdAt),
        updatedAt: strOrNull(r.updatedAt),
        eventId: typeof r.eventId === "number" ? r.eventId : null,
        eventTitle: strOrNull(r.eventTitle),
        eventDeleted: bool(r.eventDeleted),
        userId: num(r.userId),
        userName: str(r.userName),
        userEmail: str(r.userEmail),
        userProfileImageUrl: strOrNull(r.userProfileImageUrl),
    };
}

export function normalizeInquiryDetail(value: unknown): Inquiry {
    return normalizeInquiry(obj(value));
}

export function normalizePage<T>(value: unknown, mapItem: (raw: Raw) => T): PageResponse<T> {
    const r = obj(value);
    const content = list(r.content, mapItem);
    const page = num(r.page);
    const totalPages = num(r.totalPages, content.length > 0 ? 1 : 0);
    return {
        content,
        page,
        size: num(r.size, content.length),
        total: num(r.total, content.length),
        totalPages,
        first: bool(r.first, page === 0),
        //missing "last" = stop paging, so a broken response can't cause endless requests
        last: bool(r.last, true),
    };
}

function normalizeCategoryCounts(value: unknown): CategoryCount[] {
    const counts = new Map<EventCategory, number>(CATEGORIES.map((c) => [c, 0]));
    list(value, (r) => r).forEach((r) => {
        const category = oneOf(r.category, CATEGORIES, "OTHER");
        if (typeof r.category === "string" && counts.has(category)) counts.set(category, num(r.count));
    });
    return CATEGORIES.map((category) => ({ category, count: counts.get(category) ?? 0 }));
}

export function normalizeDashboard(value: unknown): AdminDashboard {
    const r = obj(value);
    const local = num(r.localUsers);
    const google = num(r.googleUsers);
    const kakao = num(r.kakaoUsers);
    return {
        totalUsers: num(r.totalUsers, local + google + kakao),
        localUsers: local,
        socialUsers: num(r.socialUsers, google + kakao),
        googleUsers: google,
        kakaoUsers: kakao,
        newUsersToday: num(r.newUsersToday),
        newUsersThisWeek: num(r.newUsersThisWeek),
        newUsers30Days: num(r.newUsers30Days),
        totalEvents: num(r.totalEvents),
        upcomingEvents: num(r.upcomingEvents),
        newEvents7Days: num(r.newEvents7Days),
        newEvents30Days: num(r.newEvents30Days),
        pendingRequests: num(r.pendingRequests),
        approvedRequests: num(r.approvedRequests),
        rejectedRequests: num(r.rejectedRequests),
        openInquiries: num(r.openInquiries),
        inProgressInquiries: num(r.inProgressInquiries),
        resolvedInquiries: num(r.resolvedInquiries),
        eventsPerCategory: normalizeCategoryCounts(r.eventsPerCategory),
        latestUsers: list(r.latestUsers, normalizeUser),
        latestEvents: list(r.latestEvents, normalizeEvent),
        latestInquiries: list(r.latestInquiries, normalizeInquiry),
    };
}

export function normalizeDeletePreview(value: unknown): DeletePreview {
    const r = obj(value);
    return {
        target: r.target === "EVENT" ? "EVENT" : "USER",
        id: num(r.id),
        name: strOrNull(r.name),
        events: num(r.events),
        images: num(r.images),
        profileImage: bool(r.profileImage),
        participants: num(r.participants),
        inquiries: num(r.inquiries),
        detachedInquiries: num(r.detachedInquiries),
    };
}
