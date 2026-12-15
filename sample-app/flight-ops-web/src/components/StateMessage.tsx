import type { ReactNode } from 'react';
import styles from './StateMessage.module.css';

interface StateMessageProps {
  title: string;
  children?: ReactNode;
  variant?: 'info' | 'error' | 'loading';
  action?: ReactNode;
}

export function StateMessage({ title, children, variant = 'info', action }: StateMessageProps) {
  const className = variant === 'error' ? `${styles.state} ${styles.error}` : styles.state;
  return (
    <div className={className} role={variant === 'error' ? 'alert' : 'status'}>
      {variant === 'loading' && <span className={styles.spinner} aria-hidden="true" />}
      <p className={styles.title}>{title}</p>
      {children && <p className={styles.body}>{children}</p>}
      {action}
    </div>
  );
}
