import styles from './OfflineIndicator.module.css';

export function OfflineIndicator() {
  return (
    <span
      className={styles.indicator}
      role="status"
      title="The Flight Ops API is unreachable, so bundled demo data is shown."
      data-testid="offline-indicator"
    >
      <span className={styles.dot} aria-hidden="true" />
      Offline demo data
    </span>
  );
}
