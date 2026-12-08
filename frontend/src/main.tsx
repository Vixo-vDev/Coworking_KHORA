import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Aquí y no inline en index.html, para que la CSP no necesite permitir scripts inline.
document.documentElement.classList.add('js');

createRoot(document.getElementById('root')!).render(<App />);
