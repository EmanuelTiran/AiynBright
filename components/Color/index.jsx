"use client";

import { useEffect, useState } from "react";
import Popup from "../Popup";
import { useT } from "../Language";
import { FiBookmark, FiRefreshCw } from "react-icons/fi";
import styles from "./style.module.css";
import flowStyles from "../Blur/flow.module.css";
import { secondaryAction } from "../Blur/FlowUI";

const COLORS = [
  "red",
  "blue",
  "green",
  "yellow",
  "purple",
  "orange",
  "lightblue",
];

const CHARACTERS = [
  "9",
  "5",
  "7",
  "1",
  "8",
  "2",
  "4",
  "6",
  "0",
  "A",
  "S",
  "D",
  "F",
  "E",
  "V",
  "G",
  "I",
  "M",
  "N",
  "B",
  "Z",
  "W",
];

function getNextColor(
  currentColor,
  excludedColor,
) {
  const currentIndex =
    COLORS.indexOf(currentColor);

  for (
    let offset = 1;
    offset <= COLORS.length;
    offset += 1
  ) {
    const nextColor =
      COLORS[
        (currentIndex +
          offset +
          COLORS.length) %
          COLORS.length
      ];

    if (nextColor !== excludedColor) {
      return nextColor;
    }
  }

  return currentColor;
}

export default function ColorChanger({
  user,
  colorsUser,
}) {
  const t = useT();
  const [fontColor, setFontColor] = useState(
    colorsUser?.font_color ?? "orange",
  );

  const [
    backgroundColor,
    setBackgroundColor,
  ] = useState(
    colorsUser?.background_color ?? "darkblue",
  );

  const [
    currentCharacterIndex,
    setCurrentCharacterIndex,
  ] = useState(0);

  const [
    colorWeaknesses,
    setColorWeaknesses,
  ] = useState(() =>
    Array.isArray(user?.colorWeaknesses)
      ? user.colorWeaknesses
      : [],
  );

  const [isSaving, setIsSaving] =
    useState(false);

  const [saveError, setSaveError] =
    useState("");

  useEffect(() => {
    const nextPathname =
      `/color/${backgroundColor}_${fontColor}`;

    if (
      window.location.pathname !== nextPathname
    ) {
      window.history.replaceState(
        {},
        "",
        nextPathname,
      );
    }
  }, [backgroundColor, fontColor]);

  const changeCharacter = () => {
    setCurrentCharacterIndex(
      (currentIndex) =>
        (currentIndex + 1) %
        CHARACTERS.length,
    );
  };

  const handleMistake = async () => {
    const result = {
      background_color: backgroundColor,
      font_color: fontColor,
    };

    const updatedWeaknesses = [
      ...colorWeaknesses,
      result,
    ];

    setIsSaving(true);
    setSaveError("");

    try {
      const response = await fetch(
        "/api/updateUser",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            updateData: {
              colorWeaknesses:
                updatedWeaknesses,
            },
          }),
        },
      );

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(
          payload.message ||
            "Failed to save the result.",
        );
      }

      setColorWeaknesses(
        updatedWeaknesses,
      );

      changeCharacter();
    } catch (error) {
      setSaveError(
        error.message ||
          "Failed to save the result.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const fontTileStyle = {
    backgroundImage:
      `linear-gradient(45deg, ${fontColor} 25%, transparent 25%, transparent 75%, ${fontColor} 75%, ${fontColor}), ` +
      `linear-gradient(45deg, ${fontColor} 25%, transparent 25%, transparent 75%, ${fontColor} 75%, ${fontColor})`,
  };

  const backgroundTileStyle = {
    backgroundImage:
      `linear-gradient(45deg, ${backgroundColor} 25%, transparent 25%, transparent 75%, ${backgroundColor} 75%, ${backgroundColor}), ` +
      `linear-gradient(45deg, ${backgroundColor} 25%, transparent 25%, transparent 75%, ${backgroundColor} 75%, ${backgroundColor})`,
  };

  // Only the layout around the test changed; the plate and every action are as before.
  const swatch = (color) => <span aria-hidden="true" className={styles.dot} style={{ backgroundColor: color }} />;

  return (
    <main className={`${flowStyles.flow} min-h-[calc(100vh-72px)] bg-stone-50 px-4 py-6 text-base text-slate-950 sm:py-10`}>
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xl font-bold tracking-tight">{t("Color")} <span className="font-normal text-slate-700">/ {t("AyinBright")}</span></p>
          <p className="text-slate-700">{t("At your own pace")}</p>
        </div>

        <section className={styles.card} aria-labelledby="color-test-title">
          <header className={styles.hero}>
            <div>
              <p className={styles.eyebrow}>{colorsUser ? t("Color training") : t("Color and contrast")}</p>
              <h1 id="color-test-title" className={styles.title}>
                {t("Find the character")}<br /><span className={styles.accent}>{t("in the pattern.")}</span>
              </h1>
              <p className={styles.description}>
                {t("Change the colors and the character at your own pace. If a character is hard to see, press “{mistake}” to save the combination.", { mistake: t("Mistake") })}
              </p>
            </div>
            <ul className={styles.legend}>
              <li className={styles.chip}>{swatch(backgroundColor)}{t("Background")}</li>
              <li className={styles.chip}>{swatch(fontColor)}{t("Character")}</li>
            </ul>
          </header>

          <div className={styles.body}>
            <div className={styles.help}>
              <Popup key={colorsUser ? "training" : "test"} type="color" training={Boolean(colorsUser)} />
            </div>

            <div className={styles.plate}>
              <div
                className={styles.rekaBackground}
                style={backgroundTileStyle}
              >
                <div
                  className={styles.font}
                  style={fontTileStyle}
                >
                  {
                    CHARACTERS[
                      currentCharacterIndex
                    ]
                  }
                </div>
              </div>
            </div>

            <div className={styles.controls}>
              <button
                type="button"
                className={secondaryAction}
                onClick={() =>
                  setBackgroundColor(
                    (current) =>
                      getNextColor(
                        current,
                        fontColor,
                      ),
                  )
                }
              >
                {swatch(backgroundColor)}
                {t("Change Background Color")}
              </button>

              <button
                type="button"
                className={secondaryAction}
                onClick={() =>
                  setFontColor((current) =>
                    getNextColor(
                      current,
                      backgroundColor,
                    ),
                  )
                }
              >
                {swatch(fontColor)}
                {t("Change Font Color")}
              </button>

              <button
                type="button"
                className={secondaryAction}
                onClick={changeCharacter}
              >
                <FiRefreshCw aria-hidden="true" focusable="false" />
                {t("Change Character")}
              </button>

              <button
                type="button"
                className={styles.mistake}
                onClick={handleMistake}
                disabled={isSaving}
              >
                <FiBookmark aria-hidden="true" focusable="false" />
                {isSaving
                  ? t("Saving…")
                  : t("Mistake")}
              </button>
            </div>

            {saveError && (
              <p
                role="alert"
                className="text-red-700"
              >
                {t(saveError)}
              </p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
