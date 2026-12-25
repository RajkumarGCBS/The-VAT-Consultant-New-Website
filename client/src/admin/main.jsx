import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './fonts.css';
import './admin.css';
import App from './App.jsx';
import { ToastHost, ConfirmHost } from './ui.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ToastHost>
      <ConfirmHost>
        <App />
      </ConfirmHost>
    </ToastHost>
  </StrictMode>,
);
