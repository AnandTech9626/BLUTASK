import { PRODUCT_NAME } from '@blutask/shared';

export function Brand({ compact = false, variant = 'light', className = '', decorative = false }) {
  return (
    <span className={`inline-flex max-w-full items-center justify-center overflow-hidden rounded-control bg-surface ${variant === 'dark' ? 'ring-1 ring-white/20' : ''} ${className}`}>
      {compact
        ? <img src="/blutask-mark.png" width="64" height="64" alt={decorative ? '' : PRODUCT_NAME} className="size-9 shrink-0" />
        : <img src="/blutask-logo.png" width="2172" height="724" alt={decorative ? '' : `${PRODUCT_NAME} — Teams, Projects, Tasks`} className="h-auto w-full" />}
    </span>
  );
}
