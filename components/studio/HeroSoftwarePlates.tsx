import styles from './HeroSoftwarePlates.module.css';

/** One quiet peripheral workspace plate, decorative and non-interactive.
 * The workspace plate is an original abstract interface illustration,
 * not actual customer records, performance figures or live status. */
export default function HeroSoftwarePlates() {
  return (
    <div className={styles.plates} aria-hidden="true">
      <div className={`${styles.plate} ${styles.browser}`}>
        <div className={styles.chrome}>
          <span className={styles.dots}><i /><i /><i /></span>
          <span className={styles.address} />
          <span className={styles.chromeIcon} />
        </div>
        <div className={styles.storefront} />
      </div>

    </div>
  );
}
