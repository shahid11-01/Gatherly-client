import api from "../api/axios";
import { ParticipantResponse } from "../types/participant";

export async function joinRequest(eventId: number): Promise<void> {
    await api.post(`/participant/join/${eventId}`);
}

export async function getParticipants(eventId: number): Promise<ParticipantResponse[]> {
    const response = await api.get<ParticipantResponse[]>(`/participant/participants/${eventId}`);
    return response.data;
}

export async function approveRequest(participantUserId: number, eventId: number): Promise<void> {
    await api.patch(`/participant/approve/${participantUserId}/${eventId}`);
}

export async function rejectRequest(participantUserId: number, eventId: number): Promise<void> {
    await api.patch(`/participant/reject/${participantUserId}/${eventId}`);
}

//호스트가 승인된 참가자를 삭제 (backend: @DeleteMapping)
export async function deleteParticipant(participantUserId: number, eventId: number): Promise<void> {
    await api.delete(`/participant/deleteParticipant/${participantUserId}/${eventId}`);
}

//참가자가 이벤트에서 나가기
export async function leaveEvent(eventId: number): Promise<void> {
    await api.delete(`/participant/leaveEvent/${eventId}`);
}

//참가 요청 취소
export async function cancelRequest(eventId: number): Promise<void> {
    await api.delete(`/participant/cancel/${eventId}`);
}
