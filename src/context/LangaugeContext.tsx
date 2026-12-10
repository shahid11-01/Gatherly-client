import { DEFAULT_LANGAUGE, isLanguage, language, LOCALE_TAGS, Translation, translations } from "@/src/localization";
import * as SecureStore from "expo-secure-store";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Alert } from "react-native";

const LANG_KEY = "app_language";
//set once the first-launch intro (Splash -> Onboarding -> Language) is finished; never cleared by logout
const INTRO_DONE_KEY = "app_intro_done";

interface LanguageContextType {
    language: language;
    t: Translation;
    //BCP 47 tag for toLocaleDateString / toLocaleTimeString
    locale: string;
    setLanguage: (lang: language) => Promise<void>;
    //false until the saved language and intro flag have been read (render nothing before that)
    ready: boolean;
    introDone: boolean;
    completeIntro: () => Promise<void>;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
    const [language, setLang] = useState<language>(DEFAULT_LANGAUGE);
    const [introDone, setIntroDone] = useState(false);
    const [ready, setReady] = useState(false);

    // load saved language and intro flag on app start
    useEffect(() => {
        (async () => {
            try {
                const [saved, intro] = await Promise.all([
                    SecureStore.getItemAsync(LANG_KEY),
                    SecureStore.getItemAsync(INTRO_DONE_KEY),
                ]);
                if (isLanguage(saved)) setLang(saved);
                // a saved language means the intro was finished by an earlier app version
                setIntroDone(intro === "true" || isLanguage(saved));
            } catch {
                // unreadable storage: keep the defaults, the user can pick again
            } finally {
                setReady(true);
            }
        })();
    }, []);

    // React Native's global alert(message) always uses the English title "Alert"
    // (react-native/Libraries/Core/setUpAlert.js). Every screen reports success/failure with alert(),
    // so the title is replaced here with one in the chosen language.
    useEffect(() => {
        const title = translations[language].common.notice;
        globalThis.alert = (message?: unknown) => Alert.alert(title, String(message ?? ""));
    }, [language]);

    const setLanguage = useCallback(async (lang: language) => {
        setLang(lang);
        try {
            await SecureStore.setItemAsync(LANG_KEY, lang);   // persist
        } catch {
            // the choice still applies for this session
        }
    }, []);

    const completeIntro = useCallback(async () => {
        setIntroDone(true);
        try {
            await SecureStore.setItemAsync(INTRO_DONE_KEY, "true");
        } catch {
            // worst case the intro is shown again on the next launch
        }
    }, []);

    const value = useMemo<LanguageContextType>(() => ({
        language,
        t: translations[language],
        locale: LOCALE_TAGS[language],
        setLanguage,
        ready,
        introDone,
        completeIntro,
    }), [language, setLanguage, ready, introDone, completeIntro]);

    return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
    const ctx = useContext(LanguageContext);
    if (!ctx) throw new Error("useLanguage must be used inside LanguageProvider");
    return ctx;
}
