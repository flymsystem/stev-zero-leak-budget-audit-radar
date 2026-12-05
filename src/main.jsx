import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

const font = new URLSearchParams(location.search).get('font') || localStorage.getItem('zlr-font');
if (font) document.documentElement.dataset.font = font;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
