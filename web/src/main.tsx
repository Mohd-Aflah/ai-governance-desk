// AI Governance Desk. Copyright (c) 2026 Mohammed Aflah.
import '@fontsource-variable/archivo/standard.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { browserDesk, loadEngine } from './browserDesk';
import { serverDesk } from './desk';
import { samples } from './samples';
import './style.css';

const openDesk =
  import.meta.env.MODE === 'demo'
    ? async () => browserDesk(await loadEngine(), localStorage, samples)
    : async () => serverDesk();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App openDesk={openDesk} />
  </StrictMode>,
);
