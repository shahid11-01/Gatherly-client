import { BrandColors, Colors } from "@/src/theme/colors";
import { EventStatus, Provider, Role } from "@/src/types/admin";
import { InquiryStatus } from "@/src/types/inquiry";

export interface ChipColor {
    color: string;
    background: string;
}

export const INQUIRY_STATUS_COLORS: Record<InquiryStatus, ChipColor> = {
    OPEN: { color: "#B45309", background: "#FEF3C7" },
    IN_PROGRESS: { color: Colors.light.primary, background: Colors.light.primarySoft },
    RESOLVED: { color: "#15803D", background: "#DCFCE7" },
};

export const EVENT_STATUS_COLORS: Record<EventStatus, ChipColor> = {
    UPCOMING: { color: Colors.light.primary, background: Colors.light.primarySoft },
    ONGOING: { color: "#15803D", background: "#DCFCE7" },
    ENDED: { color: Colors.light.textSecondary, background: Colors.light.surfaceMuted },
};

export const ROLE_COLORS: Record<Role, ChipColor> = {
    ADMIN: { color: Colors.light.accentDark, background: Colors.light.primaryTint },
    USER: { color: Colors.light.textSecondary, background: Colors.light.surfaceMuted },
};

export const PROVIDER_COLORS: Record<Provider, ChipColor> = {
    LOCAL: { color: Colors.light.white, background: Colors.light.primary },
    GOOGLE: { color: Colors.light.white, background: BrandColors.google },
    KAKAO: { color: BrandColors.kakaoText, background: BrandColors.kakao },
};
