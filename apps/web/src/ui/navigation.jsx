import { ChevronRight, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from './controls.jsx';

export function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-2 text-sm text-muted">
        {items.map(({ label, to }, index) => (
          <li key={label} className={index === 0 && items.length > 1 ? 'hidden items-center gap-2 sm:flex' : 'flex min-w-0 items-center gap-2'}>
            {index > 0 && <ChevronRight size={14} aria-hidden="true" className="hidden shrink-0 sm:block" />}
            {to ? <Link to={to} className="rounded-sm hover:text-primary hover:underline">{label}</Link> : <span aria-current="page" className="truncate font-semibold text-navy">{label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHeader({ eyebrow, title, description, children }) {
  return (
    <section aria-label="Page introduction" className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="mb-2 text-xs font-bold tracking-label text-primary uppercase">{eyebrow}</p>}
        <h1 className="text-page font-bold tracking-tight text-navy" tabIndex={-1}>{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function Tooltip({ children, label, enabled = true }) {
  if (!enabled) return children;
  return (
    <div className="group/tooltip relative">
      {children}
      <span role="tooltip" className="pointer-events-none invisible absolute top-1/2 left-full z-30 ml-3 -translate-y-1/2 rounded-control bg-navy px-3 py-1.5 text-xs font-medium whitespace-nowrap text-white shadow-panel group-focus-within/tooltip:visible group-hover/tooltip:visible">{label}</span>
    </div>
  );
}

export function Dropdown({ label, trigger, children }) {
  const root = useRef(null);
  const summary = useRef(null);
  useEffect(() => {
    function dismiss(event) {
      if (root.current?.open && !root.current.contains(event.target)) root.current.open = false;
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, []);
  return (
    <details ref={root} className="relative" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
    }} onKeyDown={(event) => {
      if (event.key === 'Escape' && event.currentTarget.open) {
        event.currentTarget.open = false;
        summary.current?.focus();
      }
    }}>
      <summary ref={summary} aria-label={label} className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-control [&::-webkit-details-marker]:hidden">{trigger}</summary>
      <div className="absolute top-full right-0 z-30 mt-2 w-52 rounded-panel border border-line bg-surface p-1.5 shadow-float" onClick={(event) => {
        if (event.target.closest('a[href],button:not(:disabled)')) {
          root.current.open = false;
          summary.current?.focus();
        }
      }}>{children}</div>
    </details>
  );
}

export function Dialog({ open, title, onDismiss, children, className = '', closeLabel = 'Close dialog', headingClassName = '' }) {
  const id = useId();
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(event) => { event.preventDefault(); onDismiss(); }}
      className={`m-auto max-h-[100dvh] w-[calc(100%-2rem)] max-w-lg overflow-auto rounded-panel bg-surface text-navy shadow-float backdrop:bg-navy/55 ${className}`}>
      <div className={`flex items-center justify-between gap-3 p-4 ${headingClassName}`}>
        <h2 id={id} className="font-semibold">{title}</h2>
        <Button variant="quiet" className="min-h-11 min-w-11 px-2 text-inherit enabled:hover:bg-line/30" aria-label={closeLabel} onClick={onDismiss}><X size={19} aria-hidden="true" /></Button>
      </div>
      {children}
    </dialog>
  );
}

// Automatic activation, one sequential tab stop; directional keys wrap.
export function Tabs({ label, items }) {
  const id = useId();
  const [selected, setSelected] = useState(0);
  const buttons = useRef([]);
  return (
    <>
      <div role="tablist" aria-label={label} className="flex flex-wrap gap-1 border-b border-line">
        {items.map(({ label: tabLabel }, index) => (
          <button type="button" role="tab" key={tabLabel} id={`${id}-tab-${index}`} aria-selected={index === selected} aria-controls={`${id}-panel-${index}`} tabIndex={index === selected ? 0 : -1}
            ref={(node) => { buttons.current[index] = node; }}
            onClick={() => setSelected(index)} onKeyDown={(event) => {
              const offsets = { ArrowRight: 1, ArrowLeft: -1 };
              let next;
              if (event.key === 'Home') next = 0;
              else if (event.key === 'End') next = items.length - 1;
              else if (Object.hasOwn(offsets, event.key)) next = (index + offsets[event.key] + items.length) % items.length;
              else return;
              event.preventDefault(); setSelected(next); buttons.current[next]?.focus();
            }} className="border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted aria-selected:border-primary aria-selected:text-primary">{tabLabel}</button>
        ))}
      </div>
      {items.map(({ label: tabLabel, content }, index) => <div role="tabpanel" key={tabLabel} id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`} hidden={index !== selected} tabIndex={0} className="py-4">{content}</div>)}
    </>
  );
}
