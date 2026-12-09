import api from "../api/axios";
import { CreateEventRequest, EventAllResponse, EventCategory, EventResponse } from "../types/event";

type EventPage = EventAllResponse<EventResponse>;

async function getPage(path: string, params?: Record<string, string>): Promise<EventPage> {
    const response = await api.get<EventPage>(path, { params });
    return response.data;
}

//이벤트 생성 (returns the new eventId)
export async function createEvent(eventData: CreateEventRequest): Promise<number> {
    const response = await api.post<number>("/event/create", eventData);
    return response.data;
}

//이벤트 수정하기
export async function updateEvent(eventData: CreateEventRequest, eventId: number): Promise<void> {
    await api.put(`/event/updateEvent/${eventId}`, eventData);
}

//이벤트 삭제하기
export async function deleteEvent(eventId: number): Promise<void> {
    await api.delete(`/event/delete/${eventId}`);
}

//인기 있는
export function getFeatured(page = 0): Promise<EventPage> {
    return getPage(`/event/featured/${page}`);
}

//최근 이벤트
export function getNearby(page = 0): Promise<EventPage> {
    return getPage(`/event/nearby/${page}`);
}

//카테고리별로
export function getEvents(page = 0, category?: EventCategory): Promise<EventPage> {
    return getPage(`/event/eventAll/${page}`, category ? { category } : undefined);
}

export function getHosted(page = 0): Promise<EventPage> {
    return getPage(`/event/hosted/${page}`);
}

export function getJoined(page = 0): Promise<EventPage> {
    return getPage(`/event/joined/${page}`);
}

export function getPending(page = 0): Promise<EventPage> {
    return getPage(`/event/pending/${page}`);
}

export function searchEvents(title: string, page = 0): Promise<EventPage> {
    return getPage(`/event/search/${page}`, { title });
}

//해당 이벤트를 가져오기
export async function getEvent(eventId: number): Promise<EventResponse> {
    const response = await api.get<EventResponse>(`/event/${eventId}`);
    return response.data;
}
