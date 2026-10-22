import React from 'react';
import ReactDOM from 'react-dom/client';
import NoteWindow from './components/NoteWindow';
import './index.css';

ReactDOM.createRoot(document.getElementById('note-root')!).render(
  <React.StrictMode>
    <NoteWindow />
  </React.StrictMode>
);
