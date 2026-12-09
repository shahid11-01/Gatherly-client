export type ParticipantStatus = "PENDING" | "APPROVED" | "REJECTED";

//ParticipantResponse
export interface ParticipantResponse {
    participantId: number;
    userId: number;
    userName: string;
    status: ParticipantStatus;
    requestedAt: string;
}
