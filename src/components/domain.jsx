import { Link } from 'react-router-dom'
import { Check, MapPin, ShieldCheck, X } from 'lucide-react'
import { Badge, HarvestImage, cx } from './ui.jsx'
import { formatDateTime, formatNaira, harvestTiming, isHarvested, plural, remaining } from '../lib/format.js'
import { ORDER_STEPS } from '../lib/constants.js'

export function unitLabel(h) {
  return h.unit_size ? `${h.unit_size} ${h.unit}` : h.unit
}

export function HarvestTimingBadge({ harvest }) {
  return isHarvested(harvest)
    ? <Badge tone="green">Harvested · ready now</Badge>
    : <Badge tone="gold">Upcoming harvest</Badge>
}

// Card used in the marketplace list (matches the household home mockup).
export function HarvestCard({ harvest }) {
  const left = remaining(harvest)
  const soldOut = left === 0
  return (
    <Link
      to={`/market/${harvest.id}`}
      className="group flex gap-4 rounded-3xl bg-white p-3 shadow-[0_1px_2px_rgba(27,58,45,0.04)] transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-gold-500"
    >
      <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl sm:h-32 sm:w-32">
        <HarvestImage harvest={harvest} className="h-full w-full transition duration-300 group-hover:scale-105" />
        {!isHarvested(harvest) && <span className="absolute left-1.5 top-1.5 rounded-full bg-gold-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-forest-950">Upcoming</span>}
      </div>
      <div className="min-w-0 flex-1 py-1 pr-1">
        <p className="truncate font-semibold text-ink-900">{harvest.crop_name}</p>
        <p className="mt-1 flex items-center gap-1 truncate text-sm text-ink-600">
          {harvest.farmer?.verification_status === 'verified' && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-forest-700" aria-label="Verified farmer" />}
          {harvest.farmer?.farm_name}, {harvest.farmer?.location?.split(',')[0]}
        </p>
        <p className="mt-1.5 font-semibold text-forest-700">{formatNaira(harvest.price_per_unit)} <span className="font-medium">/ {unitLabel(harvest)}</span></p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-600">
          <span>{harvestTiming(harvest)}</span>
          <span className={cx('font-medium', soldOut ? 'text-red-700' : left <= 5 ? 'text-[#8A6516]' : '')}>
            {soldOut ? 'Fully reserved' : `${left} ${plural(harvest.unit, left)} left`}
          </span>
        </div>
      </div>
    </Link>
  )
}

// Reserved → Confirmed → Harvesting → Packed → Delivered
export function StatusTracker({ order }) {
  if (order.status === 'declined' || order.status === 'cancelled') {
    return (
      <div className="flex items-center gap-2 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">
        <X className="h-4 w-4" />
        {order.status === 'declined' ? 'The farmer declined this reservation. Nothing was charged.' : 'You cancelled this reservation. Nothing was charged.'}
      </div>
    )
  }
  const current = ORDER_STEPS.findIndex((s) => s.id === order.status)
  const when = (id) => order.events?.find((e) => e.status === id)?.created_at
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="Order progress">
      {ORDER_STEPS.map((step, i) => {
        const done = i <= current
        return (
          <li key={step.id} className="flex flex-col items-center text-center">
            <div className="flex w-full items-center">
              <span className={cx('h-0.5 flex-1', i === 0 ? 'opacity-0' : done ? 'bg-forest-700' : 'bg-cream-300')} />
              <span className={cx('flex h-6 w-6 shrink-0 items-center justify-center rounded-full', done ? 'bg-forest-700 text-white' : 'bg-cream-200 text-ink-400', i === current && 'ring-4 ring-forest-100')}>
                {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
              </span>
              <span className={cx('h-0.5 flex-1', i === ORDER_STEPS.length - 1 ? 'opacity-0' : i < current ? 'bg-forest-700' : 'bg-cream-300')} />
            </div>
            <span className={cx('mt-1.5 text-[11px] font-medium leading-tight', done ? 'text-forest-900' : 'text-ink-400')}>{step.label}</span>
            {done && when(step.id) && <span className="text-[10px] leading-tight text-ink-400">{formatDateTime(when(step.id)).replace(/,.*$/, '')}</span>}
          </li>
        )
      })}
    </ol>
  )
}

export function FulfilmentLine({ order }) {
  return (
    <p className="flex items-start gap-1.5 text-sm text-ink-600">
      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
      {order.fulfilment === 'collection' ? `Collect at ${order.fulfilment_detail}` : `Delivery to ${order.fulfilment_detail}`}
    </p>
  )
}

export function orderLine(order) {
  const q = order.item?.quantity ?? 0
  const h = order.item?.harvest
  return { qty: q, name: h?.crop_name ?? 'Produce', unit: h ? plural(h.unit, q) : '' }
}
