import React from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

function App() {
  return <main><h1>VisualWrapper</h1><p>סביבת למידה חזותית</p><section aria-label="Project status"><strong>שלב 1</strong><p>תשתית ראשונית: MCP Server וממשק React.</p></section></main>;
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
