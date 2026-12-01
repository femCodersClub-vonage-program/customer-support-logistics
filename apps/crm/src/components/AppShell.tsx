'use client';

import { Suspense, useState } from 'react';

import styles from '../app/layout.module.css';

import { SideNav } from './SideNav';
import { TopBar } from './TopBar';

import type { ReactNode } from 'react';

const SIDE_NAV_ID = 'crm-side-navigation';

export function AppShell({ children }: Readonly<{ children: ReactNode }>) {
  const [isSideNavExpanded, setIsSideNavExpanded] = useState(true);

  return (
    <div className={isSideNavExpanded ? styles.shell : `${styles.shell} ${styles.collapsed}`}>
      <TopBar />
      <Suspense fallback={null}>
        <SideNav
          id={SIDE_NAV_ID}
          collapsed={!isSideNavExpanded}
          onToggle={() => setIsSideNavExpanded((expanded) => !expanded)}
        />
      </Suspense>
      <main className={styles.content}>
        <div className={styles.inner}>{children}</div>
      </main>
    </div>
  );
}
