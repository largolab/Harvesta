import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BellRing, ChevronRight, Plus, Sprout } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../../data/index.js'
import { useAsync } from '../../lib/useAsync.js'
import { useRefreshOnFocus } from '../../lib/useRefreshOnFocus.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { ACTIVE_STATUSES } from '../../lib/constants.js'
import { formatNaira, formatNairaCompact, greeting, plural, timeAgo } from '../../lib/format.js'
import { orderLine } from '../../components/domain.jsx'
import { Avatar, Card, EmptyState, ErrorState, LoadingState, OrderStatusBadge } from '../../components/ui.jsx'

export default function FarmerDashboard() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const data = useAsync(async () => {
    const [farm, harvests, orders] = await Promise.all([api.getMyFarm(), api.listMyHarvests(), api.listFarmerOrders()])
    return { farm, harvests, orders }
  }, [])
  useRefreshOnFocus(data.reload)

  const stats = useMemo(() => {
    if (!data.data) return null
    const { harvests, orders } = data.data
    const live = harvests.filter((h) => h.status === 'approved')
    const reservedUnits = harvests.reduce((s, h) => s + h.quantity_reserved, 0)
    const units = [...new Set(harvests.filter((h) => h.quantity_reserved > 0).map((h) => h.unit))]
    const active = orders.filter((o) => ACTIVE_STATUSES.includes(o.status))
    const weekAgo = Date.now() - 7 * 86400000
    return {
      live: live.length,
      pending: harvests.filter((h) => h.status === 'pending_review').length,
      reserved: `${reservedUnits} ${units.length === 1 ? plural(units[0], reservedUnits) : 'units'}`,
      expected: active.reduce((s, o) => s + o.total_amount, 0) + orders.filter((o) => o.status === 'delivered').reduce((s, o) => s + o.total_amount, 0),
      week: orders.filter((o) => new Date(o.created_at).getTime() > weekAgo).length,
      newCount: orders.filter((o) => o.status === 'reserved').length,
      chart: harvests.filter((h) => h.status !== 'rejected').map((h) => ({
        name: h.crop_name.split(' ').slice(-2).join(' '),
        Reserved: h.quantity_reserved,
        Available: h.quantity_total - h.quantity_reserved,
      })),
    }
  }, [data.data])

  if (data.loading) return <LoadingState label="Loading your farm…" />
  if (data.error) return <ErrorState message={data.error} onRetry={data.reload} />
  const { farm, orders } = data.data

  return (
    <div className="space-y-5">
      <div className="-mx-4 -mt-5 rounded-b-[2rem] bg-forest-900 px-5 pb-20 pt-6 text-white md:mx-0 md:mt-0 md:rounded-[2rem] md:px-8 md:pt-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold md:text-3xl">{greeting()}, {user.full_name.split(' ')[0]}</h1>
            <p className="mt-1 text-sm text-white/75">{farm.farm_name}, {farm.location.split(',')[0]}</p>
          </div>
          <Avatar name={user.full_name} />
        </div>
        {farm.verification_status !== 'verified' && (
          <p className="mt-4 rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/90">
            {params.get('welcome') ? 'Welcome to Harvesta! ' : ''}Your farm is <strong className="text-gold-500">pending verification</strong>. Add your first harvest now; it goes live once the Harvesta team approves it.
          </p>
        )}
      </div>

      <div className="-mt-20 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Active listings" value={stats.live} hint={stats.pending ? `${stats.pending} awaiting review` : 'Visible to households'} />
        <MetricCard label="Reserved" value={stats.reserved} hint="Across all listings" />
        <MetricCard label="Expected sales" value={formatNairaCompact(stats.expected)} accent hint="Active + delivered orders" />
        <MetricCard label="Orders this week" value={stats.week} hint="Last 7 days" />
      </div>

      {stats.newCount > 0 && (
        <Link to="/farmer/reservations?filter=new" className="flex items-center gap-3 rounded-3xl bg-gold-100 p-4 text-[#6B4E10] transition hover:bg-gold-500/30">
          <BellRing className="h-5 w-5 shrink-0" />
          <span className="flex-1 text-sm"><strong>{stats.newCount} new reservation{stats.newCount === 1 ? '' : 's'}</strong> waiting for you to confirm or decline.</span>
          <ChevronRight className="h-5 w-5" />
        </Link>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <h2 className="font-semibold text-ink-900">Demand by listing</h2>
          <p className="text-sm text-ink-600">Reserved vs still available, in each listing's unit</p>
          {stats.chart.length === 0 ? <p className="py-10 text-center text-sm text-ink-600">Add a harvest to see demand here.</p> : (
            <div className="mt-4 h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart maxBarSize={56} data={stats.chart} margin={{ left: -20, right: 4, top: 4 }}>
                  <CartesianGrid vertical={false} stroke="#EFEAE0" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#5B6660' }} interval={0} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#5B6660' }} allowDecimals={false} />
                  <Tooltip cursor={{ fill: '#F0F7F2' }} contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,.08)' }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Reserved" stackId="a" fill="#1B6B47" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Available" stackId="a" fill="#E2DBCB" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-ink-900">Recent orders</h2>
            <Link to="/farmer/reservations" className="text-sm font-semibold text-forest-700">See all</Link>
          </div>
          {orders.length === 0 ? <EmptyState icon={Sprout} title="No reservations yet" text="Once households reserve your produce, they appear here." /> : (
            <div className="space-y-2">
              {orders.slice(0, 5).map((o) => {
                const l = orderLine(o)
                return (
                  <Link key={o.id} to={`/farmer/reservations?focus=${o.id}`} className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 hover:bg-cream-50">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink-900">{o.household_name}, {l.qty} {l.unit}</p>
                      <div className="mt-1 flex items-center gap-2"><OrderStatusBadge status={o.status} /><span className="text-xs text-ink-400">{timeAgo(o.created_at)}</span></div>
                    </div>
                    <p className="shrink-0 font-semibold text-ink-900">{formatNaira(o.total_amount)}</p>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <Link to="/farmer/listings/new" className="flex h-13 w-full items-center justify-center gap-2 rounded-full bg-forest-700 font-semibold text-white hover:bg-forest-800 md:w-auto md:px-8 md:inline-flex">
        <Plus className="h-5 w-5" />Add harvest
      </Link>
    </div>
  )
}

function MetricCard({ label, value, hint, accent }) {
  return (
    <Card className="p-4">
      <p className="text-sm text-ink-600">{label}</p>
      <p className={`mt-2 font-display text-2xl font-bold ${accent ? 'text-forest-700' : 'text-forest-900'}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-400">{hint}</p>}
    </Card>
  )
}
