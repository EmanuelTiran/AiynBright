import { he } from "./he";

/**
 * Translates an English source string. English is the key, so a missing entry
 * simply shows the English text. `{name}` placeholders are filled from `params`.
 */
export function translate(lang, key, params) {
  let text = lang === "he" && Object.hasOwn(he, key) ? he[key] : key;
  if (params) text = text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
  return text;
}
