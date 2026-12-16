import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

const CharacterReviewStudio = lazy(() =>
  import('./components/scene/CharacterReviewStudio').then((m) => ({
    default: m.CharacterReviewStudio,
  }))
);

const isStudioMode =
  new URLSearchParams(window.location.search).get('studio') === '1';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isStudioMode ? (
      <Suspense fallback={null}>
        <CharacterReviewStudio />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>
);
