import React from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

function App() {
  const [count, setCount] = React.useState(0);
  return <main><h1>VisualWrapper</h1><p>סביבת למידה חזותית</p><section aria-label="Project status"><strong>שלב 1</strong><p>תשתית ראשונית: MCP Server וממשק React.</p><button type="button" onClick={() => setCount(n => n + 1)}>בדיקת אינטראקציה ({count})</button></section></main>;
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
