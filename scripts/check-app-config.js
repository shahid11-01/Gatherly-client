// Checks the environment rules of app.config.ts without building anything:
// - preview / production: EXPO_PUBLIC_API_URL must be set and start with https:// (config time error otherwise)
// - development: http:// (e.g. http://10.0.2.2:9698) is allowed and the URL may be unset
// Uses fake key values only; the real .env is not read.
// Run: npm run check:app-config   (exit code 1 when a rule is broken)
/* global __dirname */
const fs = require("fs");
const path = require("path");
const Module = require("module");
const ts = require("typescript");

const FILE = path.join(__dirname, "..", "app.config.ts");
const SOURCE = fs.readFileSync(FILE, "utf8");
const { outputText } = ts.transpileModule(SOURCE, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019, esModuleInterop: true },
    fileName: FILE,
});

const FAKE = {
    KAKAO_NATIVE_APP_KEY: "0123456789abcdef0123456789abcdef",
    EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: "fake-client.apps.googleusercontent.com",
};
const VARS = ["APP_ENV", "EAS_BUILD_PROFILE", "EXPO_NO_DOTENV", "EAS_BUILD", "KAKAO_NATIVE_APP_KEY", "EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID", "EXPO_PUBLIC_API_URL"];

// Loads app.config.ts with exactly these variables; returns the config or the thrown error
function loadWith(env) {
    const saved = {};
    for (const name of VARS) {
        saved[name] = process.env[name];
        delete process.env[name];
    }
    Object.assign(process.env, env);
    const warn = console.warn;
    console.warn = () => {};
    try {
        const mod = new Module(FILE);
        mod.filename = FILE;
        mod.paths = Module._nodeModulePaths(path.dirname(FILE));
        mod._compile(outputText, FILE);
        const factory = mod.exports.default;
        return { config: factory({ config: {} }) };
    } catch (error) {
        return { error };
    } finally {
        console.warn = warn;
        for (const name of VARS) {
            if (saved[name] === undefined) delete process.env[name];
            else process.env[name] = saved[name];
        }
    }
}

const CASES = [
    // [description, env, expect "ok" | "error", message part]
    ["preview with https", { APP_ENV: "preview", ...FAKE, EXPO_PUBLIC_API_URL: "https://api.gatherly.test" }, "ok"],
    ["production with https", { APP_ENV: "production", ...FAKE, EXPO_PUBLIC_API_URL: "https://api.gatherly.test" }, "ok"],
    ["preview with http", { APP_ENV: "preview", ...FAKE, EXPO_PUBLIC_API_URL: "http://api.gatherly.test" }, "error", "must start with https://"],
    ["production with http", { APP_ENV: "production", ...FAKE, EXPO_PUBLIC_API_URL: "http://10.0.2.2:9698" }, "error", "must start with https://"],
    ["production without URL", { APP_ENV: "production", ...FAKE }, "error", "EXPO_PUBLIC_API_URL is not set"],
    ["EAS_BUILD_PROFILE=preview with http", { EAS_BUILD_PROFILE: "preview", ...FAKE, EXPO_PUBLIC_API_URL: "http://api.gatherly.test" }, "error", "must start with https://"],
    ["development with emulator http", { APP_ENV: "development", ...FAKE, EXPO_PUBLIC_API_URL: "http://10.0.2.2:9698" }, "ok"],
    ["development without URL", { APP_ENV: "development", ...FAKE }, "ok"],
    // eas-cli evaluates the config locally with EXPO_NO_DOTENV=1 before it loads the EAS environment: warn only
    ["eas-cli local eval, preview, nothing set", { APP_ENV: "preview", EXPO_NO_DOTENV: "1" }, "ok"],
    // The EAS build worker (EAS_BUILD=true) stays strict, also with EXPO_NO_DOTENV
    ["EAS worker, preview, nothing set", { APP_ENV: "preview", EXPO_NO_DOTENV: "1", EAS_BUILD: "true" }, "error", "KAKAO_NATIVE_APP_KEY is not set"],
    ["EAS worker, production with http", { APP_ENV: "production", EAS_BUILD: "true", ...FAKE, EXPO_PUBLIC_API_URL: "http://api.gatherly.test" }, "error", "must start with https://"],
];

let failed = 0;
for (const [name, env, expected, part] of CASES) {
    const result = loadWith(env);
    let ok;
    if (expected === "ok") ok = !result.error && result.config && result.config.android.package === "com.gatherly.app";
    else ok = !!result.error && String(result.error.message).includes(part);
    if (!ok) {
        failed++;
        const got = result.error ? `error: ${result.error.message.split("\n")[0]}` : "no error";
        console.error(`FAIL ${name}: expected ${expected}${part ? ` (${part})` : ""}, got ${got}`);
    }
}

if (failed > 0) {
    console.error(`app.config check failed: ${failed} of ${CASES.length} cases`);
    process.exit(1);
}
console.log(`app.config check OK: ${CASES.length} cases (release builds require https://, development allows http://)`);
