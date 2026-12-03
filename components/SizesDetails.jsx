"use client";
import Link from "next/link";
import React, { useState } from "react";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { motion, AnimatePresence } from "framer-motion";
import { FiArrowRight, FiBarChart2, FiChevronDown, FiEye, FiList } from "react-icons/fi";
import { useT } from "./Language";
import s from "./Profile.module.css";

// רישום כל רכיבי ה-Chart
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

const reveal = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: "auto" },
  exit: { opacity: 0, height: 0 },
  transition: { duration: 0.5 },
};

export default function SizesDetails({ simplifiedUser }) {
  const { sizeWeaknesses } = simplifiedUser;
  const t = useT();
  const dateLocale = t.lang === "he" ? t.locale : undefined;
  const [showCharts, setShowCharts] = useState(false);
  const [showTable, setShowTable] = useState(false);

  const getDataByEye = (eye) =>
    sizeWeaknesses.filter((weakness) => weakness.eye === eye);

  const generateChartData = (eye) => {
    const data = getDataByEye(eye);
    return {
      labels: data.map((w) => new Date(w.date).toLocaleDateString(dateLocale)),
      datasets: [
        {
          label: t("Font Size - {eye} eye", { eye: t(eye) }),
          data: data.map((w) => w.fontSize),
          borderColor: "rgba(75, 192, 192, 1)",
          backgroundColor: "rgba(75, 192, 192, 0.2)",
          tension: 0.3,
        },
        {
          label: t("Distance - {eye} eye", { eye: t(eye) }),
          data: data.map((w) => w.distance),
          borderColor: "rgba(255, 99, 132, 1)",
          backgroundColor: "rgba(255, 99, 132, 0.2)",
          tension: 0.3,
        },
      ],
    };
  };

  return (
    <section className={s.section} aria-labelledby="blur-profile-title">
      <header className={s.sectionHead}>
        <span className={s.icon} data-tone="blur" aria-hidden="true"><FiEye /></span>
        <div>
          <h2 id="blur-profile-title" className={s.sectionTitle}>{t("Blur Vision Profile")}</h2>
          <p className={s.meta}>{t("{count} saved results", { count: sizeWeaknesses.length })}</p>
        </div>
        {sizeWeaknesses.length > 0 && (
          <div className={s.actions}>
            <button type="button" className={s.toggle} aria-expanded={showCharts} onClick={() => setShowCharts(!showCharts)}>
              <FiBarChart2 aria-hidden="true" />
              {showCharts ? t("Hide Charts") : t("Show Charts")}
              <FiChevronDown aria-hidden="true" />
            </button>
            <button type="button" className={s.toggle} aria-expanded={showTable} onClick={() => setShowTable(!showTable)}>
              <FiList aria-hidden="true" />
              {showTable ? t("Hide Table") : t("Show Table")}
              <FiChevronDown aria-hidden="true" />
            </button>
          </div>
        )}
      </header>

      {sizeWeaknesses.length === 0 ? (
        <div className={s.empty}>
          <p>{t("No Blur Vision Data Available")}</p>
          <a href="blur" className={s.cta}>
            {t("Take Blur Vision Test")}
            <FiArrowRight aria-hidden="true" />
          </a>
        </div>
      ) : (
        <>
          <AnimatePresence>
            {showCharts && (
              <motion.div className={`${s.reveal} ${s.charts}`} {...reveal}>
                <div className={s.chart}>
                  <h3 className="text-lg font-semibold mb-2">{t("Right Eye")}</h3>
                  <Line data={generateChartData("right")} />
                </div>
                <div className={s.chart}>
                  <h3 className="text-lg font-semibold mb-2">{t("Left Eye")}</h3>
                  <Line data={generateChartData("left")} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {showTable && (
              <motion.div className={s.reveal} {...reveal}>
                <div className={s.tableWrap}>
                  <table className={s.table}>
                    <thead>
                      <tr>
                        <th>{t("Font Size")}</th>
                        <th>{t("Distance")}</th>
                        <th>{t("Eye")}</th>
                        <th>{t("Date")}</th>
                        <th>{t("Action")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sizeWeaknesses.map((weakness, index) => (
                        <tr key={index}>
                          <td>{weakness.fontSize}</td>
                          <td>{weakness.distance}</td>
                          <td>{t(weakness.eye || "right")}</td>
                          <td>{new Date(weakness.date).toLocaleDateString(dateLocale)}</td>
                          <td>
                            <Link
                              href={`blur/improve/${weakness.fontSize}_${weakness.distance}_${weakness.eye || "right"}`}
                              className={s.improve}
                            >
                              {t("Improve")}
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
        </>
      )}
    </section>
  );
}
