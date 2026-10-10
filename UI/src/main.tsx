import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ScaleSlayer } from './index';
// Hosts import the stylesheet the same way: import 'scale-slayer/style.css'.
import './styles/scale-slayer.css';
import './styles/site.css';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Missing #root element');

createRoot(rootElement).render(
    <StrictMode>
        <main className="site">
            <ScaleSlayer standalone />
        </main>
    </StrictMode>,
);
