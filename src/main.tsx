import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { startServer } from './api/client.ts';
import './styles.css';

startServer().then((mode) => {
  document.documentElement.dataset.api = mode;
});

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
