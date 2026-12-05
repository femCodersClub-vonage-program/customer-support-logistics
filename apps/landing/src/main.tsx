import '@csl/design-tokens';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import './styles/landing.css';
import { App } from './App.tsx';

const root = document.getElementById('root');

if (!root) {
  throw new Error('Root element #root was not found');
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
