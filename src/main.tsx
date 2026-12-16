import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

// If opened inside LINE's built-in browser without ?openExternalBrowser=1,
// perform a single safe redirect so LINE hands off directly to native Safari / Chrome
// (full WebGL FPS, smooth Web Audio & Save Card download!).
if (typeof navigator !== 'undefined' && /Line\//i.test(navigator.userAgent)) {
  const current = new URL(window.location.href);
  if (!current.searchParams.has('openExternalBrowser')) {
    current.searchParams.set('openExternalBrowser', '1');
    window.location.replace(current.toString());
  }
}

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
