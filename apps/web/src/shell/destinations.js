import { Bell, CalendarDays, ChartNoAxesColumnIncreasing, ClipboardList, FolderKanban, LayoutDashboard, ListTodo, Settings, ShieldCheck, Users } from 'lucide-react';

export const destinations = [
  { key: 'dashboard', label: 'Dashboard', path: '/', icon: LayoutDashboard, group: 'Workspace' },
  { key: 'my-tasks', label: 'My Tasks', path: '/my-tasks', icon: ListTodo, group: 'Workspace', description: 'A focused view of the work assigned to you.' },
  { key: 'tasks', label: 'Tasks', path: '/tasks', icon: ClipboardList, group: 'Workspace', description: 'Find and organize work across the projects you can access.' },
  { key: 'projects', label: 'Projects', path: '/projects', icon: FolderKanban, group: 'Workspace', description: 'A shared home for project milestones, ownership and progress.' },
  { key: 'teams', label: 'Teams', path: '/teams', icon: Users, group: 'Workspace', description: 'See team structure and the people you work with.' },
  { key: 'calendar', label: 'Calendar', path: '/calendar', icon: CalendarDays, group: 'Workspace', description: 'See deadlines and milestones together in one schedule.' },
  { key: 'reports', label: 'Reports', path: '/reports', icon: ChartNoAxesColumnIncreasing, group: 'Workspace', roles: ['ADMIN', 'MANAGER'], description: 'Review scoped operational summaries when reporting is available.' },
  { key: 'notifications', label: 'Notifications', path: '/notifications', icon: Bell, group: 'Manage', description: 'A place for updates about the work you can access.' },
  { key: 'employees', label: 'Employee Administration', path: '/employees', icon: ShieldCheck, group: 'Manage', roles: ['ADMIN'], description: 'A workspace for authorized employee administration.' },
  { key: 'settings', label: 'Settings', path: '/settings', icon: Settings, group: 'Manage', description: 'Manage your profile and workspace preferences when connected.' },
];

// Presentation only. Absence of identity never simulates an ADMIN or MANAGER.
export function navigationFor(identity) {
  return destinations.filter(({ roles }) => !roles || roles.includes(identity?.role));
}
