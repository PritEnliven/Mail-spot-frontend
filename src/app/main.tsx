// First: takes over a "Login as user" session handed to this tab before
// any other module reads the stored session.
import '@utils/userStorage';
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

import App from './App.tsx';
import AppToast from '@components/ui/toast/ToastNotification.tsx';
import ErrorBoundary from '@components/ErrorBoundary';

import 'ckeditor5/ckeditor5.css';
import 'simplebar-react/dist/simplebar.min.css';
import 'flatpickr/dist/flatpickr.min.css';
import "flatpickr/dist/flatpickr.css";
import "flatpickr/dist/themes/material_green.css";

import "bootstrap/dist/css/bootstrap.min.css";
import 'react-tooltip/dist/react-tooltip.css';
import GlobalUIRoot from './GlobalUiRoot.tsx';

createRoot(document.getElementById('root')!).render(
    <ErrorBoundary>
        <BrowserRouter>
            <GlobalUIRoot />
            <App />
            <AppToast />
        </BrowserRouter>
    </ErrorBoundary>
)