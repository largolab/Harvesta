import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ClipboardList, RotateCw } from 'lucide-react'
import { api } from '../../data/index.js'
import { useAsync } from '../../lib/useAsync.js'
import { useRefreshOnFocus } from '../../lib/useRefreshOnFocus.js'
import { CLOSED_STATUSES, NEXT_ACTION_LABEL, NEXT_STATUS, ORDER_STATUS } from '../../lib/constants.js'
import { formatDateTime, formatNaira, formatDate } from '../../lib/format.js'
import { StatusTracker, orderLine } from '../../components/domain.jsx'
import { Avatar, Button, Card, Chips, EmptyState, ErrorState, InlineError, OrderStatusBadge, PageTitle, SkeletonList, cx } from '../../components/ui.jsx'

const FILTERS = {
  all: () => true,
  new: (o) => o.status === 'reserved',
  progress: (o) => ['confirmed', 'harvesting', 'packed'].includes(o.status),
  closed: (o) => CLOSED_STATUSES.includes(o.status),
}

export default function FarmerReservations() {
  const [params, setParams] = useSearchParams()
  const filter = FILTERS[params.get('filter')] ? params.get('filter') : 'all'
  const focus = params.get('focus')
  const { data, loading, error, reload, setData } = useAsync(() => api.listFarmerOrders(), [])
  useRefreshOnFocus(reload)
  const orders = data || []
  const count = (k) => orders.filter(FILTERS[k]).length
  const list = orders.filter(FILTERS[filter])

  useEffect(() => {
    if (focus && data) document.getElementById(`order-${focus}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [focus, data])

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Reservations" subtitle={data ? `${count('new')} new to confirm, ${count('progress')} in progress` : 'Incoming household reservations'}
        action={<Button variant="outline" size="sm" onClick={() => reload()} aria-label="Refresh"><RotateCw className="h-4 w-4" /><span className="hidden sm:inline">Refresh</span></Button>} />
      <Chips
        options={[
          { id: 'all', label: 'All', count: data ? orders.length : undefined },
          { id: 'new', label: 'New', count: data ? count('new') : undefined },
          { id: 'progress', label: 'In progress', count: data ? count('progress') : undefined },
          { id: 'closed', label: 'Closed', count: data ? count('closed') : undefined },
        ]}
        value={filter}
        onChange={(id) => setParams(id === 'all' ? {} : { filter: id })}
      />
      <div className="mt-4 space-y-3">
        {loading ? <SkeletonList rows={3} />
          : error ? <ErrorState message={error} onRetry={reload} />
          : list.length === 0 ? <EmptyState icon={ClipboardList} title="Nothing here" text={filter === 'new' ? 'No reservations are waiting for a decision.' : 'Reservations from households will appear here.'} />
          : list.map((o) => <ReservationCard key={o.id} order={o} highlight={o.id === focus} onChange={(next) => setData((all) => all.map((x) => (x.id === next.id ? next : x)))} />)}
      </div>
    </div>
  )
}

function ReservationCard({ order, onChange, highlight }) {
  const [busy, setBusy] = useState(null)
  const [err, setErr] = useState('')
  const line = orderLine(order)
  const act = async (status) => {
    if (status === 'declined' && !window.confirm(`Decline ${order.household_name}'s reservation? The ${line.qty} ${line.unit} go back on sale.`)) return
    setBusy(status); setErr('')
    try { onChange(await api.updateOrderStatus(order.id, status)) } catch (e) { setErr(e.message) } finally { setBusy(null) }
  }
  const next = NEXT_STATUS[order.status]
  return (
    <Card id={`order-${order.id}`} data-testid={`farmer-order-${order.code}`} className={cx(highlight && 'ring-2 ring-gold-500')}>
      <div className="flex items-start gap-3">
        <Avatar name={order.household_name} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink-900">{order.household_name}</p>
          <p className="text-sm text-ink-600">Household, {order.household_location?.split(',')[0]}</p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>
      <p className="mt-3 font-semibold text-ink-900">{line.name} × {line.qty}</p>
      <p className="text-sm text-ink-600">
        {line.qty} {line.unit}, {order.fulfilment === 'collection' ? `collection at ${order.fulfilment_detail}` : `delivery to ${order.fulfilment_detail}`}
      </p>
      <p className="mt-1 text-xs text-ink-400">Order {order.code} · reserved {formatDateTime(order.created_at)} · harvest {formatDate(order.item?.harvest?.harvest_date)}</p>

      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          <p className="text-xs text-ink-600">Amount · not yet paid</p>
          <p className="font-display text-xl font-bold text-forest-700">{formatNaira(order.total_amount)}</p>
        </div>
      </div>

      {!['reserved', 'declined', 'cancelled'].includes(order.status) && <div className="mt-4"><StatusTracker order={order} /></div>}
      {['declined', 'cancelled'].includes(order.status) && <p className="mt-3 text-sm text-ink-600">{ORDER_STATUS[order.status].label}. The quantity was returned to your listing.</p>}

      {order.status === 'reserved' && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={() => act('declined')} loading={busy === 'declined'} disabled={!!busy}>Decline</Button>
          <Button onClick={() => act('confirmed')} loading={busy === 'confirmed'} disabled={!!busy}>Confirm</Button>
        </div>
      )}
      {next && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-cream-100 p-3">
          <span className="text-sm text-ink-600">Next step: <strong className="text-ink-900">{ORDER_STATUS[next].label}</strong></span>
          <Button size="sm" onClick={() => act(next)} loading={busy === next}>{NEXT_ACTION_LABEL[order.status]}</Button>
        </div>
      )}
      {err && <div className="mt-3"><InlineError>{err}</InlineError></div>}
    </Card>
  )
}
