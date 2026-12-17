import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './design-system.js';
import { ANIMATIONS_CSS } from './design-system.js';
import App from './App.jsx';
import MicrosoftClarity from './MicrosoftClarity.jsx';
import ClarityRouteTracker from './ClarityRouteTracker.jsx';
import SeoMeta from './utils/SeoMeta.jsx';
import './index.css';

// Critical CSS animations injected before render to avoid FOUC
const style = document.createElement('style');
style.textContent = ANIMATIONS_CSS;
document.head.appendChild(style);

// Base SEO meta — updated dynamically by usePageMeta on each route
const baseMeta = document.createElement('script');
baseMeta.type = 'application/ld+json';
baseMeta.setAttribute('data-seo-base', 'true');
baseMeta.textContent = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'BookMe',
  url: typeof window !== 'undefined' ? window.location.origin : 'https://yourdomain.com',
  description: 'Create beautiful, high-converting landing pages in minutes.',
});
document.head.appendChild(baseMeta);

// Base canonical
const canonical = document.createElement('link');
canonical.rel = 'canonical';
if (typeof window !== 'undefined') canonical.href = window.location.href;
document.head.appendChild(canonical);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider defaultTheme="midnight">
        <MicrosoftClarity />
        <ClarityRouteTracker />
        <SeoMeta />
        <App />
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
);
