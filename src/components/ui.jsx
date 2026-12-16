import { AlertCircle, Apple, Bean, Carrot, Inbox, Leaf, Loader2, Minus, Plus, RotateCw, Wheat } from 'lucide-react'
import { initials } from '../lib/format.js'
import { ORDER_STATUS } from '../lib/constants.js'

export const cx = (...c) => c.filter(Boolean).join(' ')

export function Logo({ light = false, className = '' }) {
  return (
    <span className={cx('inline-flex items-center gap-2 font-display font-bold tracking-wide', light ? 'text-white' : 'text-forest-900', className)}>
      <span className="h-5 w-5 rounded-full bg-gold-500" aria-hidden />
      HARVESTA
    </span>
  )
}

const BTN = {
  primary: 'bg-forest-700 text-white hover:bg-forest-800 disabled:bg-forest-700/50',
  gold: 'bg-gold-500 text-forest-950 hover:bg-gold-600 disabled:opacity-60',
  dark: 'bg-forest-800 text-white hover:bg-forest-950 disabled:opacity-60',
  secondary: 'bg-cream-200 text-forest-950 hover:bg-cream-300 disabled:opacity-60',
  outline: 'border border-cream-300 bg-white text-forest-900 hover:bg-cream-100 disabled:opacity-60',
  ghost: 'text-forest-700 hover:bg-forest-50 disabled:opacity-50',
  danger: 'bg-red-50 text-red-700 hover:bg-red-100 disabled:opacity-60',
}
const SIZE = { sm: 'h-9 px-4 text-sm', md: 'h-11 px-5 text-[15px]', lg: 'h-13 px-6 text-base' }

export function Button({ variant = 'primary', size = 'md', loading = false, className = '', children, disabled, ...props }) {
  return (
    <button
      className={cx('inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500', BTN[variant], SIZE[size], className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
}

const TONES = {
  green: 'bg-forest-100 text-forest-700',
  gold: 'bg-gold-100 text-[#8A6516]',
  red: 'bg-red-50 text-red-700',
  grey: 'bg-cream-200 text-ink-600',
  dark: 'bg-forest-900 text-white',
  white: 'bg-white/90 text-forest-900',
}
export function Badge({ tone = 'green', className = '', children }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', TONES[tone], className)}>{children}</span>
}

export function DemoTag({ className = '', children = 'Demo data' }) {
  return <Badge tone="gold" className={className}>{children}</Badge>
}

export function OrderStatusBadge({ status, audience = 'farmer' }) {
  const s = ORDER_STATUS[status] || { label: status, tone: 'grey' }
  return <Badge tone={s.tone}>{audience === 'household' ? s.householdLabel : s.label}</Badge>
}

export function Avatar({ name, size = 'md', className = '' }) {
  const sz = size === 'lg' ? 'h-12 w-12 text-base' : size === 'sm' ? 'h-8 w-8 text-xs' : 'h-10 w-10 text-sm'
  return <span className={cx('inline-flex shrink-0 items-center justify-center rounded-full bg-gold-500 font-bold text-forest-950', sz, className)}>{initials(name)}</span>
}

export function Card({ className = '', children, ...props }) {
  const hasBg = /(^|\s)bg-/.test(className)
  return <div className={cx('rounded-3xl p-5 shadow-[0_1px_2px_rgba(27,58,45,0.04)]', !hasBg && 'bg-white', className)} {...props}>{children}</div>
}

export function LoadingState({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-ink-600" role="status">
      <Loader2 className="h-6 w-6 animate-spin text-forest-700" aria-hidden />
      <span className="text-sm">{label}</span>
    </div>
  )
}

export function SkeletonList({ rows = 3 }) {
  return (
    <div className="space-y-3" aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4 rounded-3xl bg-white p-3">
          <div className="h-24 w-24 animate-pulse rounded-2xl bg-cream-200" />
          <div className="flex-1 space-y-2 py-2">
            <div className="h-4 w-2/3 animate-pulse rounded bg-cream-200" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-cream-200" />
            <div className="h-4 w-1/3 animate-pulse rounded bg-cream-200" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl bg-white px-6 py-10 text-center" role="alert">
      <AlertCircle className="h-8 w-8 text-red-600" aria-hidden />
      <p className="font-semibold text-ink-900">We couldn't load this</p>
      <p className="max-w-sm text-sm text-ink-600">{message}</p>
      {onRetry && <Button variant="outline" size="sm" onClick={() => onRetry()}><RotateCw className="h-4 w-4" />Try again</Button>}
    </div>
  )
}

export function EmptyState({ icon: Icon = Inbox, title, text, action }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-cream-300 bg-white/60 px-6 py-12 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-forest-50"><Icon className="h-6 w-6 text-forest-700" aria-hidden /></span>
      <p className="font-display font-semibold text-forest-900">{title}</p>
      {text && <p className="max-w-sm text-sm text-ink-600">{text}</p>}
      {action}
    </div>
  )
}

export function InlineError({ children }) {
  if (!children) return null
  return <p className="flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{children}</p>
}

export function Chips({ options, value, onChange, className = '' }) {
  return (
    <div className={cx('-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]', className)} role="tablist">
      {options.map((o) => (
        <button
          key={o.id}
          role="tab"
          aria-selected={value === o.id}
          onClick={() => onChange(o.id)}
          className={cx('h-9 shrink-0 rounded-full px-4 text-sm font-medium transition-colors', value === o.id ? 'bg-forest-700 text-white' : 'bg-white text-ink-900 hover:bg-cream-200')}
        >
          {o.label}{o.count != null && <span className={cx('ml-1.5', value === o.id ? 'text-white/70' : 'text-ink-400')}>{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function QuantityStepper({ value, onChange, min = 1, max, unitLabel }) {
  const set = (n) => onChange(Math.max(min, Math.min(max ?? Infinity, n)))
  return (
    <div className="flex items-center gap-3">
      <div className="inline-flex items-center gap-1 rounded-full bg-cream-200 p-1">
        <button type="button" aria-label="Decrease quantity" onClick={() => set(value - 1)} disabled={value <= min}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-forest-900 disabled:opacity-40"><Minus className="h-4 w-4" /></button>
        <input
          aria-label="Quantity"
          inputMode="numeric"
          className="w-12 bg-transparent text-center text-lg font-semibold text-ink-900 outline-none"
          value={value}
          onChange={(e) => { const n = parseInt(e.target.value.replace(/\D/g, '') || '0', 10); onChange(Math.min(max ?? Infinity, n)) }}
          onBlur={() => set(value || min)}
        />
        <button type="button" aria-label="Increase quantity" onClick={() => set(value + 1)} disabled={max != null && value >= max}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-forest-700 text-white disabled:opacity-40"><Plus className="h-4 w-4" /></button>
      </div>
      {unitLabel && <span className="text-sm text-ink-600">{unitLabel}</span>}
    </div>
  )
}

const CATEGORY_ART = {
  grains: { icon: Wheat, bg: 'from-[#EFD9A0] to-[#D4A73E]' },
  tubers: { icon: Carrot, bg: 'from-[#E9D3B5] to-[#B98D5A]' },
  legumes: { icon: Bean, bg: 'from-[#E8C9A8] to-[#A8703F]' },
  vegetables: { icon: Leaf, bg: 'from-[#CFE5C9] to-[#4E9A62]' },
  fruits: { icon: Apple, bg: 'from-[#DDE7B0] to-[#7FA23A]' },
}

// Shows the produce photo, or a clean illustrated tile when there is none.
export function HarvestImage({ harvest, className = '', iconSize = 'h-10 w-10' }) {
  if (harvest?.image_url) {
    return <img src={harvest.image_url} alt={harvest.crop_name} className={cx('object-cover', className)} loading="lazy" />
  }
  const art = CATEGORY_ART[harvest?.category] || CATEGORY_ART.vegetables
  const Icon = art.icon
  return (
    <div className={cx('flex items-center justify-center bg-gradient-to-br', art.bg, className)} role="img" aria-label={harvest?.crop_name}>
      <Icon className={cx('text-white/90 drop-shadow-sm', iconSize)} strokeWidth={1.5} />
    </div>
  )
}

export function Field({ label, error, hint, children, htmlFor }) {
  return (
    <label className="block" htmlFor={htmlFor}>
      <span className="mb-1.5 block text-sm font-semibold text-ink-900">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-ink-600">{hint}</span>}
      {error && <span className="mt-1 block text-xs font-medium text-red-700">{error}</span>}
    </label>
  )
}

export const inputClass = 'h-12 w-full rounded-2xl border border-cream-300 bg-white px-4 text-[15px] text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-forest-700 focus:ring-2 focus:ring-forest-700/15'

export function PageTitle({ title, subtitle, action }) {
  return (
    <div className="mb-5 flex items-start justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-bold text-forest-900 md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-600">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function Stat({ label, value, accent = false, hint }) {
  return (
    <Card className="p-4">
      <p className="text-sm text-ink-600">{label}</p>
      <p className={cx('mt-2 font-display text-2xl font-bold', accent ? 'text-forest-700' : 'text-forest-900')}>{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-400">{hint}</p>}
    </Card>
  )
}

export function ProgressBar({ value, className = '' }) {
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div className={cx('h-2.5 overflow-hidden rounded-full bg-cream-200', className)} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-forest-700 transition-all" style={{ width: `${pct}%` }} />
    </div>
  )
}
