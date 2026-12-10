import api, { UPLOAD_TIMEOUT_MS } from "../api/axios";
import { ChangePasswordRequest, UpdateUserRequest, UpdateUserResponse } from "../types/auth";
import { toUploadFile, UploadSource } from "../utils/upload";

//회원 정보 수정: returns the updated user (+ new tokens when the email changed)
export async function updateUser(data: UpdateUserRequest): Promise<UpdateUserResponse> {
    const response = await api.put<UpdateUserResponse>("/auth/update", data);
    return response.data;
}

export async function changePassword(data: ChangePasswordRequest): Promise<void> {
    await api.post("/auth/changePassword", data);
}

export async function verifyPassword(password: string): Promise<void> {
    await api.post("/auth/verify", { password });
}

//프로필 사진 업로드 (authenticated; multipart field "image"; returns the full image URL)
export async function uploadProfileImage(image: UploadSource): Promise<string> {
    const formData = new FormData();
    formData.append("image", toUploadFile(image, "profile.jpg"));
    //no Content-Type here: React Native adds "multipart/form-data; boundary=..." (see api/axios.ts)
    const response = await api.post<string>("/auth/user/me/image", formData, {
        timeout: UPLOAD_TIMEOUT_MS,
    });
    return response.data;
}
