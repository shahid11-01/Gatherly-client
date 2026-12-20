import type { ConfigContext, ExpoConfig } from "expo/config";

// Per-environment app config (replaces app.json).
// - development: Kakao TEST app ("Gatherly-TEST"); values from a local .env or the EAS "development" environment.
//   A missing value only warns, so `expo start` keeps working.
// - preview / production: original Kakao app ("Gatherly"); values from the EAS "preview" / "production" environments.
//   A missing or malformed value stops the build with a clear error.
// No keys are written here: see .env.example and KAKAO_SETUP_CHECKLIST.md.

type AppEnv = "development" | "preview" | "production";
const APP_ENVS: readonly AppEnv[] = ["development", "preview", "production"];

// APP_ENV is set per build profile in eas.json; EAS_BUILD_PROFILE is set by EAS itself. Local runs default to development.
function resolveAppEnv(): AppEnv {
    const raw = (process.env.APP_ENV || process.env.EAS_BUILD_PROFILE || "development").trim();
    if (!(APP_ENVS as readonly string[]).includes(raw)) {
        throw new Error(`[app.config] APP_ENV must be one of ${APP_ENVS.join(", ")} (got "${raw}").`);
    }
    return raw as AppEnv;
}

const APP_ENV = resolveAppEnv();
const IS_RELEASE = APP_ENV !== "development";

// eas-cli (build, credentials, env:*) runs `expo config` locally with EXPO_NO_DOTENV=1, and does it once BEFORE it
// has loaded the EAS environment variables (it needs the projectId from this config to fetch them). Throwing there
// aborts every eas command with only "expo config --json exited with non-zero code: 1". So during that local
// eas-cli evaluation we only warn; the native build on the EAS worker (EAS_BUILD=true) and local
// prebuild / run:android stay strict, and they are where the values actually get baked into the app.
const IS_EAS_CLI_LOCAL_EVAL = !!process.env.EXPO_NO_DOTENV && process.env.EAS_BUILD !== "true";
const STRICT = IS_RELEASE && !IS_EAS_CLI_LOCAL_EVAL;

// optionalInDevelopment: may be unset locally (no warning), but must be valid when set
// releaseValid/releaseFormat: stricter rule for preview/production builds (checked on top of `valid`)
type Check = {
    name: string;
    hint: string;
    valid: (value: string) => boolean;
    format: string;
    optionalInDevelopment?: boolean;
    releaseValid?: (value: string) => boolean;
    releaseFormat?: string;
};

const REQUIRED: Check[] = [
    {
        name: "KAKAO_NATIVE_APP_KEY",
        hint: "Kakao Native App Key (developers.kakao.com > App > App Keys). TEST app for development, original app for preview/production.",
        valid: (v) => /^[0-9a-f]{32}$/i.test(v),
        format: "32 hex characters",
    },
    {
        name: "EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID",
        hint: "Google OAuth WEB client ID; must equal google.client-id / GOOGLE_CLIENT_ID on the backend.",
        valid: (v) => v.endsWith(".apps.googleusercontent.com"),
        format: "...apps.googleusercontent.com",
    },
    {
        name: "EXPO_PUBLIC_API_URL",
        hint: "Backend origin, e.g. https://api.example.com (development: http://10.0.2.2:9698 or unset).",
        valid: (v) => /^https?:\/\/[^\s/]+/i.test(v),
        format: "http(s)://host[:port]",
        // Unset in development = the app uses the Metro dev server host (src/constants/app.ts)
        optionalInDevelopment: true,
        // Release builds talk to the real server: HTTPS only (Android release builds also block cleartext http)
        releaseValid: (v) => /^https:\/\/[^\s/]+/i.test(v),
        releaseFormat: "https://host (preview/production builds must not use plain http)",
    },
];

function readEnv(): Record<string, string | undefined> {
    const problems: string[] = [];
    const values: Record<string, string | undefined> = {};
    for (const check of REQUIRED) {
        const value = process.env[check.name]?.trim() || undefined;
        values[check.name] = value;
        if (!value) {
            if (!IS_RELEASE && check.optionalInDevelopment) continue;
            problems.push(`  - ${check.name} is not set. ${check.hint}`);
        } else if (!check.valid(value)) {
            problems.push(`  - ${check.name} does not look right (expected ${check.format}). ${check.hint}`);
        } else if (IS_RELEASE && check.releaseValid && !check.releaseValid(value)) {
            problems.push(`  - ${check.name} must start with https:// in ${APP_ENV} builds (expected ${check.releaseFormat}).`);
        }
    }
    if (problems.length > 0) {
        const header = `[app.config] ${APP_ENV} build:`;
        if (STRICT) {
            throw new Error(
                `${header} missing or invalid environment variables:\n${problems.join("\n")}\n` +
                `Set them in the EAS "${APP_ENV}" environment (eas env:set, see KAKAO_SETUP_CHECKLIST.md).`,
            );
        }
        if (IS_RELEASE) {
            // eas-cli local evaluation (see IS_EAS_CLI_LOCAL_EVAL): the EAS build worker re-checks strictly
            console.warn(`${header} not checked yet (eas-cli has not loaded the EAS "${APP_ENV}" environment):\n${problems.join("\n")}`);
            return values;
        }
        // Development: Metro and an installed dev client still work; only a new native build would lack Kakao.
        console.warn(`${header} using fallbacks for:\n${problems.join("\n")}\nSet them in .env (see .env.example).`);
    }
    if (IS_RELEASE && values.EXPO_PUBLIC_API_URL && /example\.com/i.test(values.EXPO_PUBLIC_API_URL)) {
        console.warn(`[app.config] ${APP_ENV} build: EXPO_PUBLIC_API_URL is still the placeholder ${values.EXPO_PUBLIC_API_URL}.`);
    }
    return values;
}

const env = readEnv();

export default ({ config }: ConfigContext): ExpoConfig => ({
    ...config,
    name: "Gatherly-client",
    slug: "gatherly",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    scheme: "gatherlyclient",
    userInterfaceStyle: "automatic",
    newArchEnabled: true,
    ios: {
        supportsTablet: true,
    },
    android: {
        adaptiveIcon: {
            backgroundColor: "#E6F4FE",
            foregroundImage: "./assets/images/android-icon-foreground.png",
            backgroundImage: "./assets/images/android-icon-background.png",
            monochromeImage: "./assets/images/android-icon-monochrome.png",
        },
        edgeToEdgeEnabled: true,
        predictiveBackGestureEnabled: false,
        package: "com.gatherly.app",
    },
    web: {
        output: "single",
        favicon: "./assets/images/favicon.png",
    },
    plugins: [
        [
            "expo-splash-screen",
            {
                image: "./assets/images/splash-icon.png",
                imageWidth: 200,
                resizeMode: "contain",
                backgroundColor: "#ffffff",
                dark: {
                    backgroundColor: "#000000",
                },
            },
        ],
        "expo-secure-store",
        "expo-web-browser",
        "@react-native-google-signin/google-signin",
        [
            "@react-native-seoul/kakao-login",
            {
                // Read at config time; only a native build (EAS build / prebuild) bakes it into the app
                kakaoAppKey: env.KAKAO_NATIVE_APP_KEY ?? "KAKAO_NATIVE_APP_KEY_NOT_SET",
                kotlinVersion: "2.0.21",
            },
        ],
        "@react-native-community/datetimepicker",
        [
            "expo-build-properties",
            {
                android: {
                    extraMavenRepos: ["https://devrepo.kakao.com/nexus/content/groups/public/"],
                },
            },
        ],
    ],
    experiments: {
        typedRoutes: true,
        reactCompiler: true,
    },
    extra: {
        eas: {
            projectId: "485ae369-1ee5-4c1e-929f-8433ddecdd54",
        },
    },
    owner: "sahid01s-team",
});
