import api from "../api/axios";
import { EventImageResponse } from "../types/event";
import { toUploadFile } from "../utils/upload";

//이벤트 이미지 업로드 (authenticated)
export async function uploadEventImages(eventId: number, imageUris: string[]): Promise<EventImageResponse[]> {
    const formData = new FormData();
    imageUris.forEach((uri, index) => {
        formData.append("images", toUploadFile(uri, `image_${index}.jpg`));
    });

    const response = await api.post<EventImageResponse[]>(`/event/${eventId}/images`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
}
