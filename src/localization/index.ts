//다국어 관리

import az from "./az";
import en from "./en";
import ko from "./ko";

//지원 언어
export type language = "en" | "ko" | "az";

export type Translation = typeof en;

//언어별 번역
export const translations: Record<language, Translation> = {
    en,
    ko,
    az,
};

//기본 언어
export const DEFAULT_LANGAUGE: language = "en";

//Resolves a dotted key such as "validation.email.invalid" (returned by utils/validation).
//Falls back to English, then to the key itself.
export function translate(t: Translation, key: string): string {
    const lookup = (source: unknown): string | undefined => {
        const value = key.split(".").reduce<unknown>(
            (node, part) => (node && typeof node === "object" ? (node as Record<string, unknown>)[part] : undefined),
            source,
        );
        return typeof value === "string" ? value : undefined;
    };
    return lookup(t) ?? lookup(en) ?? key;
}
