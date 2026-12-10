import api from "../api/axios";
import { PageResponse } from "../types/admin";
import { CreateInquiryRequest, Inquiry } from "../types/inquiry";
import { normalizeInquiry, normalizeInquiryDetail, normalizePage } from "../utils/normalize";

//문의 작성
export async function createInquiry(body: CreateInquiryRequest): Promise<Inquiry> {
    const response = await api.post<unknown>("/inquiries", body);
    return normalizeInquiryDetail(response.data);
}

//내 문의 목록 (최신순)
export async function getMyInquiries(page = 0, size = 10): Promise<PageResponse<Inquiry>> {
    const response = await api.get<unknown>(`/inquiries/my/${page}`, { params: { size } });
    return normalizePage(response.data, normalizeInquiry);
}

//내 문의 상세 (다른 유저의 문의는 404)
export async function getMyInquiry(inquiryId: number): Promise<Inquiry> {
    const response = await api.get<unknown>(`/inquiries/${inquiryId}`);
    return normalizeInquiryDetail(response.data);
}

//접수(OPEN) 상태의 내 문의만 삭제 가능 (그 외 409)
export async function deleteMyInquiry(inquiryId: number): Promise<void> {
    await api.delete(`/inquiries/${inquiryId}`);
}
