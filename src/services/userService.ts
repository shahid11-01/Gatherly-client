import api from "../api/axios";
import { ChangePasswordRequest, UpdateUserRequest } from "../types/auth";
import { toUploadFile } from "../utils/upload";

export async function updateUser(data: UpdateUserRequest): Promise<void> {
    await api.put("/auth/update", data);
}

export async function changePassword(data: ChangePasswordRequest): Promise<void> {
    await api.post("/auth/changePassword", data);
}

export async function verifyPassword(password: string): Promise<void> {
    await api.post("/auth/verify", { password });
}

//프로필 사진 업로드 (authenticated; returns the full image URL)
export async function uploadProfileImage(uri: string): Promise<string> {
    const formData = new FormData();
    formData.append("image", toUploadFile(uri, "profile.jpg"));
    const response = await api.post<string>("/auth/user/me/image", formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
}
