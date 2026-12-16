import { cn } from '@/lib/utils'

const TONES = {
  success: 'border-(--ewb-success) bg-(--ewb-success-soft) text-foreground',
  primary: 'border-primary bg-(--ewb-primary-soft) text-primary',
  neutral: 'border-border bg-muted text-foreground',
  accent: 'border-foreground bg-foreground text-(--ewb-navy-foreground)',
}

export function Pill({ tone = 'neutral', children, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        TONES[tone],
        className
      )}
    >
      {children}
    </span>
  )
}

export function Section({ id, title, subtitle, children, className }) {
  return (
    <section id={id} className={cn('mx-auto w-full max-w-page px-4 py-10 md:py-14', className)}>
      {title && (
        <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
          {title}
        </h2>
      )}
      {subtitle && <p className="mt-2 max-w-prose text-muted-foreground">{subtitle}</p>}
      <div className={title ? 'mt-6' : ''}>{children}</div>
    </section>
  )
}

export function Card({ className, index = 0, children, ...rest }) {
  return (
    <div
      style={{ '--ewb-i': index }}
      className={cn('ewb-card-in rounded-xl border border-border bg-card p-5 shadow-sm', className)}
      {...rest}
    >
      {children}
    </div>
  )
}

 
export const inputCls =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40'

export function Field({ label, id, children }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
    </div>
  )
}

export function Notice({ kind = 'info', children }) {
  return (
    <p
      role={kind === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-md border px-3 py-2 text-sm',
        kind === 'error' && 'border-destructive/40 text-destructive',
        kind === 'ok' && TONES.success,
        kind === 'info' && TONES.neutral
      )}
    >
      {children}
    </p>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const money = (n) => `RD$ ${Math.round(n).toLocaleString('es-DO')}`
