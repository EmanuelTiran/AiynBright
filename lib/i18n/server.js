import "server-only";
import { cookies } from "next/headers";
import { DEFAULT_LANG, LANG_COOKIE, isLang } from "./config";
import { translate } from "./translate";

/** The visitor's language, from the cookie the logo toggle sets. */
export async function getLang() {
  const value = (await cookies()).get(LANG_COOKIE)?.value;
  return isLang(value) ? value : DEFAULT_LANG;
}

/** Server-component translator: `const t = await getT(); t("Sign in")`. */
export async function getT() {
  const lang = await getLang();
  return Object.assign((key, params) => translate(lang, key, params), { lang });
}
