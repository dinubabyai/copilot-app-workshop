import { NavLink, Outlet } from 'react-router-dom';
import styles from './Layout.module.css';
import { OfflineIndicator } from './OfflineIndicator';
import { useDataSource } from '../hooks/useDataSource';

export function Layout() {
  const { source } = useDataSource();

  return (
    <>
      <a className={styles.skipLink} href="#main-content">
        Skip to main content
      </a>
      <header className={styles.header}>
        <div className={`container ${styles.headerInner}`}>
          <NavLink to="/" className={styles.brand}>
            <svg className={styles.logo} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
              <rect width="64" height="64" rx="14" fill="#fff" />
              <path d="M14 38l36-14-8 10 8 8-10-3-8 9-2-9z" fill="#B0101C" />
            </svg>
            <span className={styles.brandText}>
              <span className={styles.brandName}>Air India</span>
              <span className={styles.brandSub}>Flight Ops</span>
            </span>
          </NavLink>
          <div className={styles.headerMeta}>
            {source === 'mock' && <OfflineIndicator />}
            <nav className={styles.nav} aria-label="Primary">
              <ul>
                <li>
                  <NavLink to="/" end className={styles.navLink}>
                    Departures
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/track" className={styles.navLink}>
                    Track a flight
                  </NavLink>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      </header>
      <main id="main-content" className={styles.main} tabIndex={-1}>
        <div className="container">
          <Outlet />
        </div>
      </main>
      <footer className={styles.footer}>
        <div className="container">
          Air India Flight Ops · All times shown in Indian Standard Time (IST) · Demo application
        </div>
      </footer>
    </>
  );
}
