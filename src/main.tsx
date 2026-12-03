import React from 'react';
import ReactDOM from 'react-dom/client';
import './design-system/tokens.css';
import { AuthProvider } from './store/AuthContext';
import { RoutineProvider } from './store/RoutineContext';
import { RoutineCartProvider } from './store/RoutineCartContext';
import { SessionProvider } from './store/SessionContext';
import { App } from './App';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <AuthProvider>
      <RoutineProvider>
        <RoutineCartProvider>
          <SessionProvider>
            <App />
          </SessionProvider>
        </RoutineCartProvider>
      </RoutineProvider>
    </AuthProvider>
  </React.StrictMode>
);
