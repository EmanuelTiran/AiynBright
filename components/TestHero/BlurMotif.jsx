import styles from "./style.module.css";

/** Three letters moving from blurred to sharp, the last held in a focus frame. Decorative only. */
export default function BlurMotif() {
  return (
    <div className={styles.blurMotif}>
      <span className={styles.blurHeavy}>A</span>
      <span className={styles.blurSoft}>A</span>
      <span className={styles.blurSharp}>A</span>
    </div>
  );
}
