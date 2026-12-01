import { Bell, ChevronDown, LogIn, Menu, PanelLeftClose, PanelLeftOpen, Search, Settings } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Avatar, Badge, Button } from '../ui/controls.jsx';
import { Breadcrumbs, Dialog, Dropdown, Tooltip } from '../ui/navigation.jsx';
import { Brand } from './Brand.jsx';
import { destinations, navigationFor } from './destinations.js';

function SidebarLinks({ id, identity, compact = false, onNavigate }) {
  const entries = navigationFor(identity);
  return (
    <nav id={id} aria-label="Main navigation" className={`space-y-6 ${compact ? 'px-2' : 'px-3'}`}>
      {['Workspace', 'Manage'].map((group) => (
        <div key={group}>
          <p className={compact ? 'sr-only' : 'mb-2 px-3 text-xs font-semibold tracking-label text-sidebar-muted uppercase'}>{group}</p>
          <ul className="space-y-1">
            {entries.filter((entry) => entry.group === group).map(({ key, label, path, icon: Icon }) => (
              <li key={key}>
                <Tooltip label={label} enabled={compact}>
                  <NavLink to={path} end={path === '/'} onClick={onNavigate} className={({ isActive }) => (
                    `relative flex min-h-10 items-center gap-3 rounded-control text-sm font-medium ${compact ? 'justify-center px-2' : 'px-3'} ${isActive ? 'bg-primary text-white before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-teal-bright' : 'text-sidebar-text hover:bg-sidebar-hover hover:text-white'}`
                  )}>
                    <Icon size={18} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
                    <span className={compact ? 'sr-only' : ''}>{label}</span>
                  </NavLink>
                </Tooltip>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Sidebar({ compact, identity, onToggle }) {
  const ToggleIcon = compact ? PanelLeftOpen : PanelLeftClose;
  return (
    <aside className={`dark-focus sticky top-0 z-20 hidden h-dvh shrink-0 flex-col border-r border-white/10 bg-navy text-white lg:flex ${compact ? 'w-sidebar-compact' : 'w-sidebar'}`}>
      <div className={`flex gap-3 border-b border-white/10 ${compact ? 'flex-col items-center px-2 py-4' : 'min-h-20 items-center justify-between px-4'}`}>
        <Link to="/" aria-label="BLUTASK dashboard" className="inline-flex rounded-control">
          <Brand compact={compact} variant="dark" decorative className={compact ? '' : 'w-36'} />
        </Link>
        <Button variant="quiet" className="min-h-9 min-w-9 shrink-0 px-2 text-sidebar-text enabled:hover:bg-sidebar-hover" aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'} aria-controls="desktop-navigation" aria-expanded={!compact} onClick={onToggle}>
          <ToggleIcon size={17} aria-hidden="true" />
        </Button>
      </div>
      <div className={`min-h-0 flex-1 py-6 ${compact ? 'short-sidebar-scroll' : 'overflow-y-auto'}`}>
        <SidebarLinks id="desktop-navigation" identity={identity} compact={compact} />
      </div>
      <div className={`border-t border-white/10 py-4 ${compact ? 'text-center' : 'px-5'}`}>
        {compact ? <span aria-label="Workspace preview" className="mx-auto block size-2 rounded-full bg-teal-bright" /> : <p className="flex items-center gap-2 text-xs text-sidebar-muted"><span className="size-2 rounded-full bg-teal-bright" aria-hidden="true" />Workspace preview</p>}
      </div>
    </aside>
  );
}

function Header({ identity, page, drawerOpen, onOpen }) {
  const name = identity?.name || 'Preview';
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-surface">
      <div className="mx-auto flex min-h-16 max-w-workspace items-center justify-between gap-2 px-4 sm:gap-4 sm:px-7 lg:px-9">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Button variant="quiet" className="min-h-11 min-w-11 shrink-0 px-2 lg:hidden" aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={drawerOpen} onClick={onOpen}><Menu size={21} aria-hidden="true" /></Button>
          <Breadcrumbs items={[{ label: 'Workspace', to: '/' }, { label: page }]} />
        </div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <button type="button" disabled title="Search is not connected" aria-label="Global search (not available)" className="flex min-h-10 min-w-10 cursor-not-allowed items-center justify-center gap-2 rounded-control border border-line bg-canvas px-2.5 text-sm text-muted sm:min-w-44 sm:justify-start sm:px-3">
            <Search size={16} aria-hidden="true" /><span className="hidden sm:inline">Search workspace</span>
          </button>
          <button type="button" disabled title="Notifications are not connected" aria-label="Notifications (not available)" className="grid size-10 cursor-not-allowed place-items-center rounded-control text-muted">
            <Bell size={18} aria-hidden="true" />
          </button>
          <span className="hidden h-7 w-px bg-line sm:block" aria-hidden="true" />
          <Dropdown label="Profile options" trigger={<><Avatar name={identity?.name} src={identity?.avatarUrl} /><span className="hidden max-w-24 truncate text-sm font-semibold text-navy md:block">{name}</span><ChevronDown className="hidden text-muted sm:block" size={14} aria-hidden="true" /></>}>
            <p className="px-3 py-2 text-xs font-semibold text-muted">{identity ? name : 'Workspace preview'}</p>
            <Link to="/settings" className="flex items-center gap-2 rounded-control px-3 py-2 text-sm hover:bg-canvas"><Settings size={16} aria-hidden="true" />Settings</Link>
            <Link to="/login" className="flex items-center gap-2 rounded-control px-3 py-2 text-sm hover:bg-canvas"><LogIn size={16} aria-hidden="true" />Sign-in concept</Link>
          </Dropdown>
        </div>
      </div>
    </header>
  );
}

export function AppShell({ identity }) {
  const { pathname } = useLocation();
  const [compact, setCompact] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const page = destinations.find(({ path }) => path === pathname.replace(/\/$/, '') || path === pathname)?.label ?? (pathname === '/about' ? 'About' : 'Page not found');
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 64rem)');
    const closeAtDesktop = ({ matches }) => { if (matches) setDrawerOpen(false); };
    desktop.addEventListener('change', closeAtDesktop);
    return () => desktop.removeEventListener('change', closeAtDesktop);
  }, []);
  return (
    <div className="flex min-h-dvh bg-canvas">
      <a href="#main-content" className="sr-only z-50 rounded-control bg-surface px-4 py-3 font-semibold text-primary focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
      <Sidebar compact={compact} identity={identity} onToggle={() => setCompact((value) => !value)} />
      <Dialog open={drawerOpen} onDismiss={() => setDrawerOpen(false)} title="Workspace navigation" closeLabel="Close navigation"
        className="dark-focus drawer-panel bg-navy text-white" headingClassName="border-b border-white/10">
        <div className="px-4 py-4"><Brand variant="dark" decorative className="w-36" /></div>
        <SidebarLinks id="mobile-navigation" identity={identity} onNavigate={() => setDrawerOpen(false)} />
        <div className="px-5 py-5"><Badge>Workspace preview</Badge></div>
      </Dialog>
      <div className="min-w-0 flex-1">
        <Header identity={identity} page={page} drawerOpen={drawerOpen} onOpen={() => setDrawerOpen(true)} />
        <main id="main-content" tabIndex={-1} className="mx-auto max-w-workspace px-4 py-7 outline-none sm:px-7 sm:py-9 lg:px-9 lg:py-10"><Outlet /></main>
      </div>
    </div>
  );
}
