import api, { UPLOAD_TIMEOUT_MS } from "../api/axios";
import { EventImageResponse } from "../types/event";
import { toUploadFile, UploadSource } from "../utils/upload";

//이벤트 이미지 업로드 (authenticated; multipart field "images", see EventController)
export async function uploadEventImages(eventId: number, images: UploadSource[]): Promise<EventImageResponse[]> {
    const formData = new FormData();
    images.forEach((image, index) => {
        formData.append("images", toUploadFile(image, `image_${index}.jpg`));
    });

    //no Content-Type here: React Native adds "multipart/form-data; boundary=..." (see api/axios.ts)
    const response = await api.post<EventImageResponse[]>(`/event/${eventId}/images`, formData, {
        timeout: UPLOAD_TIMEOUT_MS,
    });
    return response.data;
}
