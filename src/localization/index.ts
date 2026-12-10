//다국어 관리

import az from "./az";
import en from "./en";
import ko from "./ko";

//지원 언어
export type language = "en" | "ko" | "az";

export type Translation = typeof en;

//언어별 번역 (ko and az are typed as Translation, so a missing key is a compile error)
export const translations: Record<language, Translation> = {
    en,
    ko,
    az,
};

//기본 언어 (used only until the saved choice is loaded, or when nothing was chosen yet)
export const DEFAULT_LANGAUGE: language = "en";

//BCP 47 tags for date / number formatting, so dates follow the chosen app language, not the device locale
export const LOCALE_TAGS: Record<language, string> = {
    en: "en-US",
    ko: "ko-KR",
    az: "az-AZ",
};

export function isLanguage(value: unknown): value is language {
    return value === "en" || value === "ko" || value === "az";
}

//Fills "{name}" placeholders: fmt("{count} left", { count: 3 }) -> "3 left"
export function fmt(template: string, values: Record<string, string | number>): string {
    return template.replace(/\{(\w+)\}/g, (match, name: string) =>
        name in values ? String(values[name]) : match,
    );
}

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
