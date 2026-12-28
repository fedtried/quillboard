import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App';
import SingleWindow from './shell/SingleWindow';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <SingleWindow><App /></SingleWindow>
    </BrowserRouter>
  </StrictMode>,
);
