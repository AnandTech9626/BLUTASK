import { CircleAlert, FolderOpen } from 'lucide-react';
import { Button } from './controls.jsx';

export function Skeleton({ className = '' }) {
  return <span aria-hidden="true" className={`block rounded-control bg-line ${className}`} />;
}

export function EmptyState({ icon: Icon = FolderOpen, title, description, children }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-panel border border-line bg-surface px-6 py-14 text-center shadow-panel sm:py-20">
      <span className="mb-5 grid size-12 place-items-center rounded-panel bg-teal-soft text-primary"><Icon size={21} aria-hidden="true" /></span>
      <h2 className="text-xl font-semibold text-navy">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

export function LoadingState({ label = 'Loading' }) {
  return (
    <div role="status" className="grid gap-4 rounded-panel border border-line bg-surface p-6">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-5 w-1/3" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-2/3" />
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', description, onRetry }) {
  return (
    <div role="alert" className="flex flex-wrap items-start gap-4 rounded-panel border border-danger/20 bg-danger-soft p-5">
      <CircleAlert size={20} aria-hidden="true" className="shrink-0 text-danger" />
      <div className="min-w-0 flex-1"><h2 className="font-semibold text-navy">{title}</h2>{description && <p className="mt-1 text-sm text-muted">{description}</p>}</div>
      {onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
    </div>
  );
}
