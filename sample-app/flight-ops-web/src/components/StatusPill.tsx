import type { FlightStatus } from '../api/types';
import { STATUS_LABELS } from '../utils/status';
import styles from './StatusPill.module.css';

interface StatusPillProps {
  status: FlightStatus;
  size?: 'default' | 'large';
}

export function StatusPill({ status, size = 'default' }: StatusPillProps) {
  const className = [styles.pill, styles[status.toLowerCase()], size === 'large' ? styles.large : '']
    .filter(Boolean)
    .join(' ');
  return (
    <span className={className} data-status={status}>
      {STATUS_LABELS[status]}
    </span>
  );
}
