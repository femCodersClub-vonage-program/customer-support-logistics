import { Outlet } from 'react-router';

import { ActiveCallBanner } from './ActiveCallBanner.tsx';
import { CustomerNav } from './CustomerNav.tsx';
import './navigation.css';

export function CustomerLayout() {
  return (
    <div className="customer-shell">
      <ActiveCallBanner />
      <Outlet />
      <CustomerNav />
    </div>
  );
}
