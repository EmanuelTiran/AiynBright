"use client"
import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { FiArrowRight, FiChevronDown, FiCrosshair, FiList } from "react-icons/fi";
import { useT } from "./Language";
import s from "./Profile.module.css";

export default function FieldDetails({ simplifiedUser }) {
    const t = useT();
    const [showDetails, setShowDetails] = useState(false); // מצב להצגת הפרטים
    const results = simplifiedUser.fieldWeaknesses;

    return (
        <section className={s.section} aria-labelledby="field-profile-title">
            <header className={s.sectionHead}>
                <span className={s.icon} data-tone="field" aria-hidden="true"><FiCrosshair /></span>
                <div>
                    <h2 id="field-profile-title" className={s.sectionTitle}>{t("Field Weaknesses")}</h2>
                    <p className={s.meta}>{t("{count} saved results", { count: results.length })}</p>
                </div>
                {results.length > 0 && (
                    <div className={s.actions}>
                        <button type="button" className={s.toggle} aria-expanded={showDetails} onClick={() => setShowDetails(!showDetails)}>
                            <FiList aria-hidden="true" />
                            {showDetails ? t("Hide Details") : t("Show Details")}
                            <FiChevronDown aria-hidden="true" />
                        </button>
                    </div>
                )}
            </header>

            {results.length === 0 ? (
                <div className={s.empty}>
                    <p>{t("No Field Vision Data Available")}</p>
                    <a href="field" className={s.cta}>
                        {t("Take Field Vision Test")}
                        <FiArrowRight aria-hidden="true" />
                    </a>
                </div>
            ) : (
                <AnimatePresence>
                    {showDetails && (
                        <motion.div
                            className={s.reveal}
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.3 }}
                        >
                            <div className={s.tableWrap}>
                                <table className={s.table}>
                                    <thead>
                                        <tr>
                                            <th>{t("Side")}</th>
                                            <th>{t("Distance")}</th>
                                            <th>{t("Date")}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {results.map((weakness, index) => (
                                            <tr key={index}>
                                                <td>
                                                    <Link href={`field/${weakness.side}_${weakness.distance}`}>
                                                        {t(weakness.side)}
                                                    </Link>
                                                </td>
                                                <td>
                                                    <Link href={`field/${weakness.side}_${weakness.distance}`}>
                                                        <span dir="ltr">{weakness.distance}</span>
                                                    </Link>
                                                </td>
                                                <td>
                                                    <Link href={`field/${weakness.side}_${weakness.distance}`}>
                                                        {new Date(weakness.date).toLocaleDateString(t.lang === "he" ? t.locale : undefined)}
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
