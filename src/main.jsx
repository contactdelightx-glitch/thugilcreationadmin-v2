import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import { watchForNewVersion } from './updateCheck';

createRoot(document.getElementById('root')).render(<App />);
watchForNewVersion();
