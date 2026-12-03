"use client";
import Link from 'next/link';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiArrowRight, FiChevronDown, FiDroplet, FiList } from 'react-icons/fi';
import { useT } from './Language';
import s from './Profile.module.css';

export default function ColorDetails({ simplifiedUser }) {
  const t = useT();
  const [showTable, setShowTable] = useState(false);
  const results = simplifiedUser.colorWeaknesses;

  return (
    <section className={s.section} aria-labelledby="color-profile-title">
      <header className={s.sectionHead}>
        <span className={s.icon} data-tone="color" aria-hidden="true"><FiDroplet /></span>
        <div>
          <h2 id="color-profile-title" className={s.sectionTitle}>{t("Color Vision Profile")}</h2>
          <p className={s.meta}>{t("{count} saved results", { count: results.length })}</p>
        </div>
        {results.length > 0 && (
          <div className={s.actions}>
            <button type="button" className={s.toggle} aria-expanded={showTable} onClick={() => setShowTable(!showTable)}>
              <FiList aria-hidden="true" />
              {showTable ? t('Hide Details') : t('Show Details')}
              <FiChevronDown aria-hidden="true" />
            </button>
          </div>
        )}
      </header>

      {results.length === 0 ? (
        <div className={s.empty}>
          <p>{t("No Color Vision Data Available")}</p>
          <a href="color" className={s.cta}>
            {t("Take Color Vision Test")}
            <FiArrowRight aria-hidden="true" />
          </a>
        </div>
      ) : (
        <AnimatePresence>
          {showTable && (
            <motion.div
              className={s.reveal}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className={s.tableWrap}>
                <table className={s.table}>
                  <thead>
                    <tr>
                      <th>{t("Background")}</th>
                      <th>{t("Text Color")}</th>
                      <th>{t("Test date")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((weakness, index) => (
                      <tr key={index}>
                        <td>
                          <Link href={`color/${weakness.background_color}_${weakness.font_color}`}>
                            <span className={s.swatch} style={{ backgroundColor: weakness.background_color }} />
                          </Link>
                        </td>
                        <td>
                          <Link href={`color/${weakness.background_color}_${weakness.font_color}`}>
                            <span className={s.swatch} style={{ backgroundColor: weakness.font_color }} />
                          </Link>
                        </td>
                        <td>
                          <Link href={`color/${weakness.background_color}_${weakness.font_color}`}>
                            {new Date(weakness.date).toLocaleDateString(t.lang === 'he' ? t.locale : undefined, {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                            })}
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </section>
  );
}
