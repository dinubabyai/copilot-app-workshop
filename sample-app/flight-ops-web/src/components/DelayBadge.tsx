import { formatDelay } from '../utils/time';
import styles from './DelayBadge.module.css';

interface DelayBadgeProps {
  delayMinutes: number;
  className?: string;
}

export function DelayBadge({ delayMinutes, className }: DelayBadgeProps) {
  if (!Number.isFinite(delayMinutes) || delayMinutes <= 0) return null;
  return (
    <span className={className ? `${styles.badge} ${className}` : styles.badge} data-testid="delay-badge">
      <svg className={styles.icon} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M8 4.5V8l2.5 1.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <span className="visually-hidden">Delay </span>
      {formatDelay(delayMinutes)}
    </span>
  );
}
