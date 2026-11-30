import OpticalIrisOrb from "@/components/OpticalIrisOrb";
import styles from "./style.module.css";

/**
 * Dark, cinematic hero shared by the vision-test landing pages (Blur, and later
 * Color and Field). It reuses the homepage's live optical eye; each test passes
 * its own decorative `motif` drawn around the eye.
 */
export default function TestHero({ id, eyebrow, title, description, motif }) {
  return (
    <header className={styles.hero} aria-labelledby={id}>
      <div className={styles.copy}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h1 id={id} className={styles.title}>{title}</h1>
        <p className={styles.description}>{description}</p>
      </div>
      <div className={styles.visual} aria-hidden="true">
        <div className={styles.orb}><OpticalIrisOrb /></div>
        {motif}
        <p className={styles.tagline}>Focus<br />Clarity<br />Health<br />Life</p>
      </div>
    </header>
  );
}

/** The brand spectrum used on the homepage headline. */
export function HeroAccent({ children }) {
  return <span className={styles.accent}>{children}</span>;
}

/** Key facts below the hero, each with a minimal line icon. */
export function TestFacts({ items }) {
  return (
    <ul className={styles.facts}>
      {items.map(({ Icon, label }) => (
        <li key={label}><span className={styles.factIcon}><Icon aria-hidden="true" focusable="false" /></span>{label}</li>
      ))}
    </ul>
  );
}

export const testActions = { primary: styles.primary, secondary: styles.secondary, group: styles.actionGroup };
export const testCard = { card: styles.card, body: styles.body, note: styles.note };
