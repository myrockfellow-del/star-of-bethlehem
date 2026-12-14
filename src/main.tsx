import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { CharacterReviewStudio } from './components/scene/CharacterReviewStudio';

const isStudioMode =
  new URLSearchParams(window.location.search).get('studio') === '1';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isStudioMode ? <CharacterReviewStudio /> : <App />}
  </StrictMode>
);
