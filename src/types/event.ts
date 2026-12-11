import { ParticipantStatus } from "./participant";

export type EventCategory =
    | "MUSIC"
    | "SPORTS"
    | "OUTDOOR"
    | "TECH"
    | "FOOD_AND_DRINK"
    | "ARTS"
    | "GAMING"
    | "COOKING"
    | "EDUCATION"
    | "OTHER";

//이벤트 생성/수정 요청 (EventRequestDto). Dates are ISO strings.
export interface CreateEventRequest {
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    maxParticipants: number;
    category: EventCategory;
    //tokens from POST /event/staged-images; the backend attaches them in the same transaction as the event
    imageTokens?: string[];
}

//EventResponseDto
export interface EventResponse {
    eventId: number;
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    category: EventCategory;
    maxParticipants: number;
    //original uploads, in display order (full URLs)
    imageUrls: string[];
    //per image, same order as imageUrls: original, detail-size (displayUrl) and list-size (thumbnailUrl) URLs.
    //Missing on older backends: read photos through eventPhotos() (utils/imageUrl), which falls back.
    images?: EventImageResponse[];
    //very old responses had a single photo field
    imageUrl?: string | null;
    participantCount: number;
    hostName: string;
    //only filled by GET /event/{eventId}
    myStatus?: ParticipantStatus | null;
}

//EventImageResponse
export interface EventImageResponse {
    id: number;
    //original upload
    url: string;
    //normalized for the detail screen (max 1600 px); the original until the server has processed it.
    //Optional/possibly empty only for older backends: always read it through eventPhotos().
    displayUrl?: string | null;
    //small version for lists (max 400 px); falls back to displayUrl on the server
    thumbnailUrl?: string | null;
}

//StagedImageResponse (POST /event/staged-images)
export interface StagedImageResponse {
    token: string;
}

//EventAllResponse<T>
export interface EventAllResponse<T> {
    events: T[];
    page: number;
    size: number;
    total: number;
    totalPages: number;
    last: boolean;
}
