const naira = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 })

export function formatNaira(value) {
  // Intl sometimes renders "NGN"; force the ₦ sign.
  return naira.format(Number(value) || 0).replace('NGN', '₦').replace(/\s/g, '')
}

export function formatNairaCompact(value) {
  const n = Number(value) || 0
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M`
  if (n >= 10_000) return `₦${Math.round(n / 1000)}k`
  return formatNaira(n)
}

export function todayISO() {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

export function parseDate(iso) {
  if (!iso) return null
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function formatDate(iso, opts = { day: 'numeric', month: 'short' }) {
  const d = parseDate(iso)
  return d ? d.toLocaleDateString('en-GB', opts) : ''
}

export function formatLongDate(iso) {
  return formatDate(iso, { day: 'numeric', month: 'long', year: 'numeric' })
}

export function formatDateTime(ts) {
  if (!ts) return ''
  return new Date(ts).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
}

export function timeAgo(ts) {
  const s = Math.max(0, (Date.now() - new Date(ts).getTime()) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

export function isHarvested(harvest) {
  return harvest.harvest_date <= todayISO()
}

export function daysUntil(iso) {
  const d = parseDate(iso)
  const t = parseDate(todayISO())
  return Math.round((d - t) / 86400000)
}

export function harvestTiming(harvest) {
  if (isHarvested(harvest)) return `Harvested ${formatDate(harvest.harvest_date)}`
  const n = daysUntil(harvest.harvest_date)
  return `Harvest in ${n} day${n === 1 ? '' : 's'} · ${formatDate(harvest.harvest_date)}`
}

export function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('')
}

export function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export function remaining(harvest) {
  return Math.max(0, Number(harvest.quantity_total) - Number(harvest.quantity_reserved))
}

export function plural(unit, qty) {
  if (qty === 1) return unit
  if (/(sh|ch|x|s)$/.test(unit)) return unit + 'es'
  return unit + 's'
}

// Phone numbers: accept 0803..., 803..., +234803...; store as 234XXXXXXXXXX
export function normalisePhone(input = '') {
  let d = String(input).replace(/\D/g, '')
  if (d.startsWith('234')) d = d.slice(3)
  if (d.startsWith('0')) d = d.slice(1)
  return d ? '234' + d : ''
}

export function displayPhone(p = '') {
  const d = normalisePhone(p).slice(3)
  return d ? `+234 ${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : ''
}
