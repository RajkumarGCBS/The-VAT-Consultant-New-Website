import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App.jsx';

const root = document.getElementById('root');
// Blog pages carry their content in <script type="application/json" id="page-data">.
const dataEl = document.getElementById('page-data');
const data = dataEl ? JSON.parse(dataEl.textContent) : null;
const app = <StrictMode><App path={location.pathname} data={data} /></StrictMode>;
// The production build ships pre-rendered HTML; the dev server starts empty.
if (root.firstElementChild) hydrateRoot(root, app); else createRoot(root).render(app);

// Count the page view for the visitor statistics in /superadmin (no cookies).
try {
  fetch('/api/public/pv', {
    method: 'POST', keepalive: true,
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'tvc' },
    body: JSON.stringify({ path: location.pathname, ref: document.referrer || undefined }),
  }).catch(() => {});
} catch (e) { /* ignore */ }
