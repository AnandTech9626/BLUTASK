import { useEffect, useRef } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { LoginPage } from './pages/LoginPage.jsx';
import { AboutPage, Dashboard, DestinationPage, MissingPage } from './pages/WorkspacePages.jsx';
import { AppShell } from './shell/AppShell.jsx';
import { destinations } from './shell/destinations.js';

export function App({ identity = null }) {
  const { pathname } = useLocation();
  const previousPath = useRef(pathname);
  useEffect(() => {
    const heading = document.querySelector('main h1');
    document.title = heading ? `${heading.textContent} | BLUTASK` : 'BLUTASK';
    if (previousPath.current !== pathname) {
      previousPath.current = pathname;
      window.scrollTo(0, 0);
      heading?.focus({ preventScroll: true });
    }
  }, [pathname]);
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<AppShell identity={identity} />}>
        <Route index element={<Dashboard />} />
        {destinations.filter(({ key }) => key !== 'dashboard').map((entry) => <Route key={entry.key} path={entry.path} element={<DestinationPage entry={entry} />} />)}
        <Route path="/about" element={<AboutPage />} />
        <Route path="*" element={<MissingPage />} />
      </Route>
    </Routes>
  );
}
