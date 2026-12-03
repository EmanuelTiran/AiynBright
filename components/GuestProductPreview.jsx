import Link from "next/link";
import { AccountAction, GuestAccess } from "./GuestAccess";
import styles from "./GuestPreview.module.css";
import { getT } from "@/lib/i18n/server";

const products = {
  blur: {
    title: "Blur Vision", description: "Explore character recognition at different sizes, one eye at a time.",
    instructions: ["Sit 1 metre from the screen at eye level.", "Cover the other eye gently and keep room lighting consistent.", "Use the same glasses or contacts when comparing tests."],
    href: "/blur/diagnosis", rules: "/blurRules.txt", className: styles.blur,
  },
  color: {
    title: "Color Vision", description: "Explore how characters appear against different background and character colors.",
    instructions: ["The exercise lets you adjust the background and character colors.", "Change the character as you work through combinations.", "Record combinations you find difficult in your personal results."],
    href: "/color", className: styles.color,
  },
  field: {
    title: "Field Vision", description: "Explore characters at different positions on either side of the screen.",
    instructions: ["Screen calibration helps position the character during the exercise.", "Choose a side and adjust the character position with the left and right controls.", "Record difficult positions in your personal results."],
    href: "/field", rules: "/fieldsRules.txt", className: styles.field,
  },
};

export default async function GuestProductPreview({ product, training = false }) {
  const t = await getT();
  const feature = products[product];
  const title = t(feature.title);
  return (
    <GuestAccess>
      <main className={`${styles.preview} ${feature.className}`}>
        <section className={styles.panel}>
          <header className={styles.intro}>
            <p className={styles.eyebrow}>{t("GUEST PREVIEW")}</p>
            <h1>{training ? t("{title} training", { title }) : title}</h1>
            <p>{t(feature.description)}</p>
          </header>
          <div className={styles.content}>
            <div className={styles.sample} aria-label={t("{title} illustrative preview", { title })}>
              <span aria-hidden="true" className={product === "color" ? styles.colorCharacter : styles.character}>9</span>
              <p>{t("Example only · Your test has not started")}</p>
            </div>
            <details className={styles.instructions} open>
              <summary>{t("How it works")}</summary>
              <ul>{feature.instructions.map((instruction) => <li key={instruction}>{t(instruction)}</li>)}</ul>
              {feature.rules && <a href={feature.rules} target="_blank" rel="noreferrer">{t("Read detailed instructions (new tab)")}</a>}
            </details>
            <div className={styles.actions}>
              <AccountAction href={feature.href}>{training ? t("Begin training") : t("Start test")}</AccountAction>
              <AccountAction href="/user" className={styles.secondary}>{t("View personal progress")}</AccountAction>
            </div>
            <p>{t("Educational exercises, not a medical diagnosis.")}</p>
            <PreviewNavigation t={t} />
          </div>
        </section>
      </main>
    </GuestAccess>
  );
}

export async function GuestUserPreview() {
  const t = await getT();

  return (
    <GuestAccess>
      <main className={`${styles.preview} ${styles.user}`}>
        <section className={styles.panel}>
          <header className={styles.intro}>
            <p className={styles.eyebrow}>{t("GUEST PREVIEW")}</p>
            <h1>{t("User Status")}</h1>
            <p>{t("A place for your saved exercises and progress, all together.")}</p>
          </header>
          <div className={styles.content}>
            <section className={styles.empty}>
              <h2>{t("Your profile")}</h2>
              <p>{t("Sign in to see your account details and personal results.")}</p>
              <AccountAction href="/user">{t("View my profile and history")}</AccountAction>
            </section>
            {Object.entries(products).map(([key, feature]) => (
              <section key={key} className={styles.empty}>
                <h2>{t("{title} results", { title: t(feature.title) })}</h2>
                <p>{t("Your saved results will appear here when you sign in. No personal results are loaded in this preview.")}</p>
                <div className={styles.actions}>
                  <AccountAction href="/user" className={styles.secondary}>{t("View {title} progress", { title: t(feature.title) })}</AccountAction>
                  <Link href={`/${key}`} className={styles.textLink}>{t("Explore {title}", { title: t(feature.title) })}</Link>
                </div>
              </section>
            ))}
          </div>
        </section>
      </main>
    </GuestAccess>
  );
}

function PreviewNavigation({ t }) {
  return (
    <nav aria-label={t("Explore AyinBright")} className={styles.browse}>
      <Link href="/blur">{t("Blur Vision")}</Link>
      <Link href="/color">{t("Color Vision")}</Link>
      <Link href="/field">{t("Field Vision")}</Link>
      <Link href="/user">{t("User Status")}</Link>
    </nav>
  );
}
