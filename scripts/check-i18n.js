// Checks that en, ko and az translation files have exactly the same keys,
// that no value is empty, and that every value uses the same {placeholders} as English.
// Run: npm run check:i18n   (exit code 1 when something is wrong)
/* global __dirname */
const fs = require("fs");
const path = require("path");
const Module = require("module");
const ts = require("typescript");

const DIR = path.join(__dirname, "..", "src", "localization");
const LANGS = ["en", "ko", "az"];

function load(lang) {
    const file = path.join(DIR, `${lang}.ts`);
    const source = fs.readFileSync(file, "utf8");
    const { outputText } = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 },
        fileName: file,
    });
    const mod = new Module(file);
    mod.filename = file;
    mod.paths = Module._nodeModulePaths(DIR);
    mod._compile(outputText, file);
    return mod.exports.default;
}

// "a.b.c" -> string value
function flatten(node, prefix = "", out = new Map()) {
    for (const [key, value] of Object.entries(node)) {
        const name = prefix ? `${prefix}.${key}` : key;
        if (value && typeof value === "object") flatten(value, name, out);
        else out.set(name, value);
    }
    return out;
}

const placeholders = (value) => new Set((String(value).match(/\{\w+\}/g) ?? []).sort());
const sameSet = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));

const flat = Object.fromEntries(LANGS.map((lang) => [lang, flatten(load(lang))]));
const problems = [];

const allKeys = new Set(LANGS.flatMap((lang) => [...flat[lang].keys()]));
for (const key of [...allKeys].sort()) {
    for (const lang of LANGS) {
        if (!flat[lang].has(key)) problems.push(`[${lang}] missing key: ${key}`);
        else if (typeof flat[lang].get(key) !== "string" || !flat[lang].get(key).trim()) {
            problems.push(`[${lang}] empty or non-string value: ${key}`);
        }
    }
    const english = flat.en.get(key);
    if (english === undefined) continue;
    const expected = placeholders(english);
    for (const lang of LANGS.slice(1)) {
        const value = flat[lang].get(key);
        if (value !== undefined && !sameSet(expected, placeholders(value))) {
            problems.push(`[${lang}] placeholders differ from en for ${key}: ${[...placeholders(value)].join(",") || "(none)"} vs ${[...expected].join(",") || "(none)"}`);
        }
    }
}

const counts = LANGS.map((lang) => `${lang}=${flat[lang].size}`).join(", ");
if (problems.length) {
    console.error(`i18n check FAILED (${counts}):`);
    problems.forEach((p) => console.error("  " + p));
    process.exit(1);
}
console.log(`i18n check OK: ${allKeys.size} keys in every language (${counts}), placeholders match.`);
