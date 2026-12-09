import api from "../api/axios";
import { AdminDashboard, AdminUser, PageResponse, ProviderFilter } from "../types/admin";

//관리자 대시보드 통계
export async function getDashboard(): Promise<AdminDashboard> {
    const response = await api.get<AdminDashboard>("/admin/dashboard");
    return response.data;
}

//유저 목록 (provider 필터 + 검색 + 페이지네이션)
export async function getUsers(
    page = 0,
    provider: ProviderFilter = "ALL",
    keyword?: string,
    size = 10,
): Promise<PageResponse<AdminUser>> {
    const response = await api.get<PageResponse<AdminUser>>(`/admin/users/${page}`, {
        params: {
            provider,
            size,
            ...(keyword ? { keyword } : {}),
        },
    });
    return response.data;
}
