import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Package, RotateCw } from 'lucide-react'
import { api } from '../../data/index.js'
import { useAsync } from '../../lib/useAsync.js'
import { useRefreshOnFocus } from '../../lib/useRefreshOnFocus.js'
import { CLOSED_STATUSES } from '../../lib/constants.js'
import { formatDate, formatNaira } from '../../lib/format.js'
import { FulfilmentLine, StatusTracker, orderLine } from '../../components/domain.jsx'
import { Button, Card, Chips, EmptyState, ErrorState, HarvestImage, InlineError, OrderStatusBadge, PageTitle, SkeletonList } from '../../components/ui.jsx'

export default function Orders() {
  const { data, loading, error, reload, setData } = useAsync(() => api.listMyOrders(), [])
  useRefreshOnFocus(reload)
  const [tab, setTab] = useState('active')
  const orders = data || []
  const active = orders.filter((o) => !CLOSED_STATUSES.includes(o.status))
  const done = orders.filter((o) => CLOSED_STATUSES.includes(o.status))
  const list = tab === 'active' ? active : done
  const committed = useMemo(() => active.reduce((s, o) => s + o.total_amount, 0), [active])

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="My orders" subtitle={data ? `${active.length} active · ${formatNaira(committed)} reserved, not paid` : 'Track every reservation from confirmation to delivery.'}
        action={<Button variant="outline" size="sm" onClick={() => reload()} aria-label="Refresh orders"><RotateCw className="h-4 w-4" /><span className="hidden sm:inline">Refresh</span></Button>} />
      <Chips options={[{ id: 'active', label: 'Active', count: data ? active.length : undefined }, { id: 'done', label: 'Completed', count: data ? done.length : undefined }]} value={tab} onChange={setTab} />
      <div className="mt-4 space-y-3">
        {loading ? <SkeletonList rows={2} />
          : error ? <ErrorState message={error} onRetry={reload} />
          : list.length === 0 ? (
            <EmptyState icon={Package} title={tab === 'active' ? 'No active reservations' : 'Nothing completed yet'}
              text={tab === 'active' ? 'Reserve produce from an upcoming harvest and track it here.' : 'Delivered, declined and cancelled orders show up here.'}
              action={tab === 'active' && <Link to="/market" className="font-semibold text-forest-700">Browse harvests</Link>} />
          ) : list.map((o) => <OrderCard key={o.id} order={o} onChange={(next) => setData((all) => all.map((x) => (x.id === next.id ? next : x)))} />)}
      </div>
    </div>
  )
}

function OrderCard({ order, onChange }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const line = orderLine(order)
  const cancel = async () => {
    if (!window.confirm(`Cancel reservation ${order.code}? The quantity goes back to the farmer.`)) return
    setBusy(true); setErr('')
    try { onChange(await api.cancelOrder(order.id)) } catch (e) { setErr(e.message) } finally { setBusy(false) }
  }
  return (
    <Card data-testid={`order-${order.code}`}>
      <div className="flex items-start gap-4">
        <HarvestImage harvest={order.item?.harvest} className="h-16 w-16 shrink-0 rounded-2xl" iconSize="h-7 w-7" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm text-ink-600">Order {order.code} · {formatDate(order.created_at)}</p>
            <OrderStatusBadge status={order.status} audience="household" />
          </div>
          <p className="mt-0.5 font-semibold text-ink-900">{line.name} × {line.qty}</p>
          <p className="text-sm text-ink-600">{order.farm?.farm_name}</p>
        </div>
      </div>
      <div className="mt-3"><FulfilmentLine order={order} /></div>
      <div className="mt-4"><StatusTracker order={order} /></div>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-cream-200 pt-3">
        <div>
          <p className="text-xs text-ink-600">Total · reserved, not paid</p>
          <p className="font-display text-lg font-bold text-forest-900">{formatNaira(order.total_amount)}</p>
        </div>
        {order.status === 'reserved' && <Button variant="danger" size="sm" onClick={cancel} loading={busy}>Cancel</Button>}
      </div>
      {err && <div className="mt-3"><InlineError>{err}</InlineError></div>}
    </Card>
  )
}
