import styles from "./style.module.css";

/** Red, green and blue (the three cone colours) turning from grey to colour. Decorative only. */
export default function ColorMotif() {
  return (
    <div className={styles.colorMotif}>
      <span className={styles.swatch} />
      <span className={styles.swatch} />
      <span className={styles.swatch} />
    </div>
  );
}
