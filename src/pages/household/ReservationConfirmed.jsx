import { Link, useParams } from 'react-router-dom'
import { CheckCircle2, Info } from 'lucide-react'
import { api } from '../../data/index.js'
import { useAsync } from '../../lib/useAsync.js'
import { formatLongDate, formatNaira } from '../../lib/format.js'
import { FulfilmentLine, StatusTracker, orderLine } from '../../components/domain.jsx'
import { Card, EmptyState, ErrorState, HarvestImage, LoadingState } from '../../components/ui.jsx'

export default function ReservationConfirmed() {
  const { orderId } = useParams()
  const { data: order, loading, error, reload } = useAsync(() => api.getMyOrder(orderId), [orderId])
  if (loading) return <LoadingState />
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!order) return <EmptyState title="Reservation not found" action={<Link to="/orders" className="font-semibold text-forest-700">Go to my orders</Link>} />
  const line = orderLine(order)
  return (
    <div className="mx-auto max-w-lg">
      <div className="flex flex-col items-center text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-forest-100"><CheckCircle2 className="h-9 w-9 text-forest-700" /></span>
        <h1 className="mt-4 font-display text-2xl font-bold text-forest-900">Harvest reserved</h1>
        <p className="mt-1 text-ink-600">Order <strong className="text-ink-900">{order.code}</strong> has been sent to {order.farm?.farm_name}. They'll confirm it before harvest.</p>
      </div>

      <Card className="mt-6">
        <div className="flex gap-4">
          <HarvestImage harvest={order.item?.harvest} className="h-20 w-20 shrink-0 rounded-2xl" iconSize="h-8 w-8" />
          <div className="min-w-0">
            <p className="font-semibold text-ink-900">{line.name} × {line.qty}</p>
            <p className="text-sm text-ink-600">{order.farm?.farm_name}</p>
            <p className="text-sm text-ink-600">Harvest date: {formatLongDate(order.item?.harvest?.harvest_date)}</p>
          </div>
        </div>
        <div className="mt-4"><FulfilmentLine order={order} /></div>
        <div className="mt-5"><StatusTracker order={order} /></div>
        <div className="mt-5 flex items-center justify-between border-t border-cream-200 pt-4">
          <span className="text-sm text-ink-600">Reservation total</span>
          <span className="font-display text-xl font-bold text-forest-700">{formatNaira(order.total_amount)}</span>
        </div>
        <p className="mt-3 flex items-start gap-2 rounded-2xl bg-gold-100 px-3 py-2.5 text-xs text-[#6B4E10]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />Reserved, not paid. No money has been taken. This is a demo reservation.
        </p>
      </Card>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link to="/orders" className="inline-flex h-12 items-center justify-center rounded-full bg-forest-700 font-semibold text-white">Track my orders</Link>
        <Link to="/market" className="inline-flex h-12 items-center justify-center rounded-full bg-cream-200 font-semibold text-forest-900">Keep shopping</Link>
      </div>
    </div>
  )
}
