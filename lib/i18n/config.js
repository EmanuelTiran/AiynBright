/** Language settings shared by server and client code. English is the default. */
export const LANG_COOKIE = "ayinbright-lang";
export const DEFAULT_LANG = "en";
export const LANGS = ["en", "he"];

export const isLang = (value) => LANGS.includes(value);
export const dirOf = (lang) => (lang === "he" ? "rtl" : "ltr");
export const localeOf = (lang) => (lang === "he" ? "he-IL" : "en-GB");
