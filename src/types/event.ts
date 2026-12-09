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
    imageUrls: string[];
    participantCount: number;
    hostName: string;
    //only filled by GET /event/{eventId}
    myStatus?: ParticipantStatus | null;
}

//EventImageResponse
export interface EventImageResponse {
    id: number;
    url: string;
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
