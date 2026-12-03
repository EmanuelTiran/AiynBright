import styles from "./style.module.css";

/**
 * A blurred letter that copies itself twice, sharper each time; the focus frame then
 * opens out of the sharp copy. Animated in CSS, decorative only.
 */
export default function BlurMotif() {
  return (
    <div className={styles.blurMotif}>
      <span className={styles.blurHeavy}>A</span>
      <span className={styles.blurSoft}>A</span>
      <span className={styles.blurSharp}>A</span>
    </div>
  );
}
