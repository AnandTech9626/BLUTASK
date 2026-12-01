import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from './App.jsx';
import { navigationFor } from './shell/destinations.js';

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

test('renders a branded workspace without role-specific links by default', () => {
  render(<MemoryRouter><App /></MemoryRouter>);
  expect(screen.getByRole('heading', { name: 'Enterprise workspace', level: 1 })).toBeVisible();
  expect(screen.getByRole('img', { name: /BLUTASK/ })).toHaveAttribute('src', '/blutask-logo.png');
  const nav = screen.getByRole('navigation', { name: 'Main navigation' });
  expect(within(nav).getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page');
  expect(within(nav).queryByRole('link', { name: 'Employee Administration' })).not.toBeInTheDocument();
  expect(within(nav).queryByRole('link', { name: 'Reports' })).not.toBeInTheDocument();
});

test.each([
  ['ADMIN', ['Dashboard', 'My Tasks', 'Tasks', 'Projects', 'Teams', 'Calendar', 'Reports', 'Notifications', 'Employee Administration', 'Settings']],
  ['MANAGER', ['Dashboard', 'My Tasks', 'Tasks', 'Projects', 'Teams', 'Calendar', 'Reports', 'Notifications', 'Settings']],
  ['MEMBER', ['Dashboard', 'My Tasks', 'Tasks', 'Projects', 'Teams', 'Calendar', 'Notifications', 'Settings']],
])('selects the expected presentation links for %s', (role, expected) => {
  expect(navigationFor({ role }).map(({ label }) => label)).toEqual(expected);
});

test('unrecognized routes show a way back', () => {
  render(<MemoryRouter initialEntries={['/missing']}><App /></MemoryRouter>);
  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Back to the workspace' })).toHaveAttribute('href', '/');
});
