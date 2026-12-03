"use client";

import React, { useLayoutEffect, useRef } from 'react';
import style from './style.module.css';
import Image from 'next/image';
import { useLang, useT } from '@/components/Language';

/**
 * In English the tagline's wide tracking makes it as long as the wordmark. Hebrew
 * text has a different length, so its tracking (and, if needed, size) is fitted
 * to the wordmark's measured width at every breakpoint.
 */
function fitTagline(mark, line) {
  line.style.fontSize = '';
  line.style.letterSpacing = '0px';
  const target = mark.getBoundingClientRect().width;
  let natural = line.getBoundingClientRect().width;
  if (!target || !natural) return;
  if (natural > target) {
    const size = parseFloat(getComputedStyle(line).fontSize);
    line.style.fontSize = `${(size * target) / natural}px`;
    natural = line.getBoundingClientRect().width;
  }
  // As in English, tracking follows every character, the last one included.
  line.style.letterSpacing = `${Math.max(0, (target - natural) / [...line.textContent].length)}px`;
}

/** The brand mark. Clicking it switches the whole site between English and Hebrew. */
export default function Logo() {
  const { lang, setLang } = useLang();
  const t = useT();
  const wordmark = useRef(null);
  const tagline = useRef(null);
  const toHebrew = lang !== 'he';
  const label = toHebrew ? 'Switch to Hebrew (עברית)' : 'מעבר לאנגלית (English)';

  useLayoutEffect(() => {
    const mark = wordmark.current;
    const line = tagline.current;
    if (lang !== 'he') return undefined;

    const fit = () => fitTagline(mark, line);
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(mark);
    document.fonts?.ready.then(fit);
    return () => {
      observer.disconnect();
      line.style.fontSize = '';
      line.style.letterSpacing = '';
    };
  }, [lang]);

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={style.logo}
      onClick={() => setLang(toHebrew ? 'he' : 'en')}
    >
      <span className={style.mark} aria-hidden="true">
        <Image
          className={style.logoIcon}
          src="/favicon.ico"
          alt=""
          width={50}
          height={50}
          priority
        />
      </span>
      <span className={style.identity}>
        <span ref={wordmark} className={style.wordmark}>
          <strong>{t('Ayin')}</strong><span>{t('Bright')}</span>
        </span>
        <span ref={tagline} className={style.tagline}>{t('See a brighter you')}</span>
      </span>
    </button>
  );
}
