import type { OnTimeStats } from '../api/types';
import styles from './StatsBar.module.css';

interface StatsBarProps {
  stats: OnTimeStats | null;
}

function formatPercentage(value: number): string {
  return `${Number.isInteger(value) ? value : value.toFixed(1)}%`;
}

export function StatsBar({ stats }: StatsBarProps) {
  if (!stats) {
    return (
      <div className={styles.stats} aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={styles.skeleton} />
        ))}
      </div>
    );
  }

  return (
    <dl className={styles.stats} aria-label="Today's departure performance">
      <div className={`${styles.stat} ${styles.good}`}>
        <dt>On time</dt>
        <dd data-testid="stat-on-time">{formatPercentage(stats.onTimePercentage)}</dd>
      </div>
      <div className={`${styles.stat} ${styles.warn}`}>
        <dt>Delayed</dt>
        <dd data-testid="stat-delayed">{stats.delayed}</dd>
      </div>
      <div className={`${styles.stat} ${styles.muted}`}>
        <dt>Cancelled</dt>
        <dd data-testid="stat-cancelled">{stats.cancelled}</dd>
      </div>
      <div className={styles.stat}>
        <dt>Avg delay</dt>
        <dd data-testid="stat-avg-delay">{stats.averageDelayMinutes} min</dd>
      </div>
    </dl>
  );
}
