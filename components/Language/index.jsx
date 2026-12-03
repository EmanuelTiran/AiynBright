"use client";

import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { DEFAULT_LANG, LANG_COOKIE, dirOf, localeOf } from "@/lib/i18n/config";
import { translate } from "@/lib/i18n/translate";

const LanguageContext = createContext({ lang: DEFAULT_LANG, setLang: () => {} });

/**
 * Holds the site language. The server reads the same cookie, so the first paint
 * is already in the right language and direction.
 */
export function LanguageProvider({ initialLang, children }) {
  const router = useRouter();
  const [lang, setLangState] = useState(initialLang);
  const [, startTransition] = useTransition();

  useLayoutEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dirOf(lang);
  }, [lang]);

  const setLang = useCallback((next) => {
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    // One transition: client text and the server-rendered pages (re-rendered with
    // the new cookie) switch together, so the two languages never show mixed.
    startTransition(() => {
      setLangState(next);
      router.refresh();
    });
  }, [router]);

  const value = useMemo(() => ({ lang, setLang }), [lang, setLang]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLang = () => useContext(LanguageContext);

/** Client-component translator: `const t = useT(); t("Sign in")`. */
export function useT() {
  const { lang } = useLang();
  return useMemo(
    () => Object.assign((key, params) => translate(lang, key, params), { lang, locale: localeOf(lang) }),
    [lang],
  );
}

/** Splits a translated "A|B|C" string into lines, for headings broken by <br />. */
export function Lines({ text }) {
  return text.split("|").flatMap((line, index) => (index ? [<br key={`br${index}`} />, line] : [line]));
}

/** Renders `<strong>…</strong>` segments of a translated string. */
export function withStrong(text, className) {
  return text.split(/(<strong>.*?<\/strong>)/g).map((part, index) =>
    part.startsWith("<strong>") ? <strong key={index} className={className}>{part.slice(8, -9)}</strong> : part);
}
