import { UserRound } from 'lucide-react';
import { useId } from 'react';

const buttonBase = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-control px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-55';
const buttonTones = {
  primary: 'border border-primary bg-primary text-white enabled:hover:bg-primary-hover',
  secondary: 'border border-line bg-surface text-navy enabled:hover:bg-canvas',
  quiet: 'border border-transparent enabled:hover:bg-canvas',
};

export function Button({ variant = 'primary', type = 'button', className = '', ...props }) {
  return <button type={type} className={`${buttonBase} ${buttonTones[variant]} ${className}`} {...props} />;
}

const controlStyle = 'min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 py-2 text-sm text-navy placeholder:text-muted disabled:cursor-not-allowed disabled:bg-canvas disabled:text-muted aria-invalid:border-danger';

function Field({ as: Control, label, hint, error, id, className = '', children, ...props }) {
  const internalId = useId();
  const controlId = id ?? internalId;
  const details = error || hint;
  const descriptionId = details ? `${controlId}-description` : undefined;
  const describedBy = [props['aria-describedby'], descriptionId].filter(Boolean).join(' ') || undefined;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={controlId} className="text-sm font-semibold text-navy">{label}</label>
      <Control {...props} id={controlId} aria-invalid={error ? true : props['aria-invalid']} aria-describedby={describedBy} className={`${controlStyle} ${className}`}>
        {children}
      </Control>
      {details && <p id={descriptionId} className={`text-sm ${error ? 'text-danger' : 'text-muted'}`}>{details}</p>}
    </div>
  );
}

export function Input(props) { return <Field as="input" {...props} />; }
export function Textarea(props) { return <Field as="textarea" rows={4} {...props} />; }
export function Select(props) { return <Field as="select" {...props} />; }

const badgeTones = {
  neutral: 'bg-canvas text-muted ring-line', info: 'bg-info-soft text-info ring-info/20',
  success: 'bg-success-soft text-success ring-success/20', warning: 'bg-warning-soft text-warning ring-warning/20',
  danger: 'bg-danger-soft text-danger ring-danger/20',
};
export function Badge({ tone = 'neutral', children }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${badgeTones[tone]}`}>{children}</span>;
}

export function Avatar({ name, src }) {
  const initials = name?.trim().split(/\s+/).slice(0, 2).map((word) => [...word][0]).join('').toUpperCase();
  return (
    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-teal-soft text-xs font-bold text-primary">
      {src ? <img src={src} alt="" className="size-full object-cover" /> : initials || <UserRound size={17} />}
    </span>
  );
}
