//문의 타입 (dto/inquiry/*)

export type InquiryCategory = "EVENT" | "ACCOUNT" | "BUG" | "OTHER";
export type InquiryStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED";

export const INQUIRY_CATEGORIES: InquiryCategory[] = ["EVENT", "ACCOUNT", "BUG", "OTHER"];
export const INQUIRY_STATUSES: InquiryStatus[] = ["OPEN", "IN_PROGRESS", "RESOLVED"];

//server-side limits (InquiryCreateRequest / InquiryReplyRequest)
export const INQUIRY_SUBJECT_MAX = 100;
export const INQUIRY_MESSAGE_MAX = 2000;

//InquiryResponse
export interface Inquiry {
    inquiryId: number;
    category: InquiryCategory;
    subject: string;
    message: string;
    status: InquiryStatus;
    adminReply: string | null;
    repliedAt: string | null;
    createdAt: string;
    updatedAt: string | null;
    //null when there is no related event, or it was deleted (then eventDeleted = true and eventTitle is kept)
    eventId: number | null;
    eventTitle: string | null;
    eventDeleted: boolean;
    userId: number;
    userName: string;
    userEmail: string;
    userProfileImageUrl: string | null;
}

//InquiryCreateRequest
export interface CreateInquiryRequest {
    category: InquiryCategory;
    eventId?: number | null;
    subject: string;
    message: string;
}
