import { ArrowRight, ClipboardList, FolderKanban, Info, LayoutGrid, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Brand } from '../shell/Brand.jsx';
import { Badge } from '../ui/controls.jsx';
import { EmptyState, ErrorState, LoadingState } from '../ui/feedback.jsx';
import { PageHeader, Tabs } from '../ui/navigation.jsx';

const shortcuts = [
  { label: 'My Tasks', caption: 'Review assigned work', to: '/my-tasks', icon: ClipboardList },
  { label: 'Projects', caption: 'Explore the project workspace', to: '/projects', icon: FolderKanban },
  { label: 'Teams', caption: 'Explore team spaces', to: '/teams', icon: Users },
];

export function Dashboard() {
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Workspace overview" title="Enterprise workspace" description="One place for your teams, projects and tasks." />
      <section className="grid items-center gap-7 rounded-panel border border-line bg-surface px-5 py-6 shadow-panel sm:px-8 sm:py-8 xl:grid-cols-[1fr_18rem]" aria-labelledby="preview-title">
        <div>
          <Badge tone="success"><span className="size-1.5 rounded-full bg-accent" aria-hidden="true" /> Design preview</Badge>
          <h2 id="preview-title" className="mt-3 text-2xl font-semibold tracking-tight text-navy">Welcome to BLUTASK</h2>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">Explore the workspace layout and navigation. No organization data is connected, and signing in is not available in this preview.</p>
          <Link to="/about" className="mt-4 inline-flex min-h-9 items-center gap-2 rounded-control text-sm font-semibold text-primary underline-offset-4 hover:underline">About this workspace <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        <Brand className="w-44 justify-self-start border border-line sm:w-60 xl:w-full xl:justify-self-end" />
      </section>
      <section aria-labelledby="shortcuts-title">
        <h2 id="shortcuts-title" className="text-lg font-semibold text-navy">Quick navigation</h2>
        <p className="mt-1 text-sm text-muted">Start with the areas you use most.</p>
        <ul className="mt-4 grid divide-y divide-line overflow-hidden rounded-panel border border-line bg-surface shadow-panel xl:grid-cols-3 xl:divide-x xl:divide-y-0">
          {shortcuts.map(({ label, caption, to, icon: Icon }) => <li key={to}>
            <Link to={to} className="group flex min-h-19 items-center gap-3 px-4 py-3.5 hover:bg-canvas focus-visible:outline-offset-[-3px] sm:px-5">
              <span className="grid size-10 shrink-0 place-items-center rounded-control bg-teal-soft text-primary"><Icon size={18} aria-hidden="true" /></span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-navy">{label}</span><span className="mt-0.5 block text-xs text-muted">{caption}</span></span>
              <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-muted group-hover:text-primary" />
            </Link>
          </li>)}
        </ul>
      </section>
      <section aria-label="Workspace status" className="flex items-start gap-3 border-t border-line pt-5 text-sm text-muted"><Info size={17} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" /><p>This preview contains no live records. Workspace activity will appear after the relevant features are connected.</p></section>
    </div>
  );
}

export function DestinationPage({ entry }) {
  const { label, description, icon } = entry;
  return <div className="space-y-7">
    <PageHeader eyebrow={entry.group} title={label} description={description}><Badge>Design preview</Badge></PageHeader>
    <EmptyState icon={icon} title={`No ${label === 'My Tasks' ? 'assigned tasks' : label.toLowerCase()} to display`} description="This page demonstrates the workspace layout. It does not load or change any records." />
  </div>;
}

export function AboutPage() {
  return <div className="space-y-7">
    <PageHeader eyebrow="Design preview" title="About this workspace" description="Preview how BLUTASK presents empty, loading and error states. These examples do not make any requests." />
    <Tabs label="Example states" items={[
      { label: 'Empty', content: <EmptyState icon={LayoutGrid} title="Nothing to show yet" description="An empty state tells you what is missing without implying an error." /> },
      { label: 'Loading', content: <LoadingState label="Loading example" /> },
      { label: 'Error', content: <ErrorState title="This view couldn’t load" description="An example of an error message. No service was contacted." /> },
    ]} />
  </div>;
}

export function MissingPage() {
  return <div className="space-y-7">
    <PageHeader title="Page not found" description="This address is not part of the BLUTASK workspace preview." />
    <Link to="/" className="inline-flex rounded-control text-sm font-semibold text-primary underline">Back to the workspace</Link>
  </div>;
}
