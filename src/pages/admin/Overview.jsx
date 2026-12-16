import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../../data/index.js'
import { useAsync } from '../../lib/useAsync.js'
import { ACTIVE_STATUSES } from '../../lib/constants.js'
import { formatNairaCompact, timeAgo } from '../../lib/format.js'
import { Card, DemoTag, ErrorState, LoadingState, PageTitle, Stat, cx } from '../../components/ui.jsx'

export default function AdminOverview() {
  const { data, loading, error, reload } = useAsync(() => api.getAdminOverview(), [])
  const derived = useMemo(() => {
    if (!data) return null
    const days = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i))
      return { key: d.toDateString(), name: d.toLocaleDateString('en-GB', { weekday: 'short' }), Reservations: 0 }
    })
    data.orders.forEach((o) => { const day = days.find((d) => d.key === new Date(o.created_at).toDateString()); if (day) day.Reservations += 1 })
    const sum = (f) => data.orders.filter(f).reduce((s, o) => s + o.total_amount, 0)
    return {
      days,
      reservedValue: sum((o) => ACTIVE_STATUSES.includes(o.status)),
      deliveredValue: sum((o) => o.status === 'delivered'),
      declined: data.orders.filter((o) => o.status === 'declined' || o.status === 'cancelled').length,
    }
  }, [data])

  if (loading) return <LoadingState />
  if (error) return <ErrorState message={error} onRetry={reload} />
  return (
    <div className="space-y-5">
      <PageTitle title="Platform overview" subtitle={new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} action={<DemoTag />} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Farmers" value={data.farmers} />
        <Stat label="Households" value={data.households} />
        <Stat label="Active listings" value={data.activeListings} />
        <Stat label="Pending verification" value={data.pendingFarmers} accent />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <QueueLink to="/admin/farmers" count={data.pendingFarmers} label="farmer applications to review" />
        <QueueLink to="/admin/listings" count={data.pendingListings} label="listings awaiting approval" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <h2 className="font-semibold text-ink-900">Reservations this week</h2>
          <p className="text-sm text-ink-600">New reservations per day</p>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart maxBarSize={56} data={derived.days} margin={{ left: -24, right: 4, top: 4 }}>
                <CartesianGrid vertical={false} stroke="#EFEAE0" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#5B6660' }} />
                <YAxis tickLine={false} axisLine={false} allowDecimals={false} tick={{ fontSize: 11, fill: '#5B6660' }} />
                <Tooltip cursor={{ fill: '#F0F7F2' }} contentStyle={{ borderRadius: 12, border: 'none' }} />
                <Bar dataKey="Reservations" fill="#1B6B47" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <Mini label="Reserved value" value={formatNairaCompact(derived.reservedValue)} />
            <Mini label="Delivered value" value={formatNairaCompact(derived.deliveredValue)} />
            <Mini label="Declined / cancelled" value={derived.declined} />
          </div>
          <p className="mt-3 text-xs text-ink-400">Demo transaction values. No payments are collected in this prototype.</p>
        </Card>
        <Card>
          <h2 className="font-semibold text-ink-900">Activity</h2>
          <ul className="mt-3 space-y-3">
            {data.activity.map((a) => (
              <li key={a.id} className="flex items-start gap-3 text-sm">
                <span className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', a.tone === 'gold' ? 'bg-gold-500' : a.tone === 'red' ? 'bg-red-500' : 'bg-forest-700')} />
                <span className="flex-1 text-ink-900">{a.text}</span>
                <span className="shrink-0 text-xs text-ink-400">{timeAgo(a.at)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}

function QueueLink({ to, count, label }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-3xl bg-white p-4 hover:bg-cream-50">
      <span className={cx('flex h-10 w-10 items-center justify-center rounded-full font-bold', count ? 'bg-gold-100 text-[#8A6516]' : 'bg-forest-50 text-forest-700')}>{count}</span>
      <span className="flex-1 text-sm text-ink-900">{label}</span>
      <ChevronRight className="h-5 w-5 text-ink-400" />
    </Link>
  )
}

function Mini({ label, value }) {
  return <div className="rounded-2xl bg-cream-100 p-3"><p className="font-display text-lg font-bold text-forest-900">{value}</p><p className="text-[11px] text-ink-600">{label}</p></div>
}
