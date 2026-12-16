import { Link, useLocation } from 'react-router-dom'
import { Pencil, Plus, Sprout } from 'lucide-react'
import { api } from '../../data/index.js'
import { useAsync } from '../../lib/useAsync.js'
import { formatNaira, harvestTiming, plural, remaining } from '../../lib/format.js'
import { HarvestTimingBadge, unitLabel } from '../../components/domain.jsx'
import { Badge, Card, EmptyState, ErrorState, HarvestImage, PageTitle, ProgressBar, SkeletonList } from '../../components/ui.jsx'

const STATUS = {
  approved: { label: 'Live', tone: 'green' },
  pending_review: { label: 'Awaiting review', tone: 'gold' },
  rejected: { label: 'Needs changes', tone: 'red' },
}

export default function FarmerListings() {
  const { data, loading, error, reload } = useAsync(() => api.listMyHarvests(), [])
  const { state } = useLocation()
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="My harvest listings" subtitle="Track reserved and remaining quantities for each harvest."
        action={<Link to="/farmer/listings/new" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-forest-700 px-4 text-sm font-semibold text-white"><Plus className="h-4 w-4" />Add</Link>} />
      {state?.flash && <p className="mb-4 rounded-2xl bg-forest-100 px-4 py-3 text-sm font-medium text-forest-800">{state.flash}</p>}
      {loading ? <SkeletonList rows={3} />
        : error ? <ErrorState message={error} onRetry={reload} />
        : data.length === 0 ? <EmptyState icon={Sprout} title="No harvests listed yet" text="List your upcoming produce so households can reserve it before harvest." action={<Link to="/farmer/listings/new" className="font-semibold text-forest-700">Add your first harvest</Link>} />
        : (
          <div className="space-y-3">
            {data.map((h) => {
              const left = remaining(h)
              const s = STATUS[h.status]
              return (
                <Card key={h.id} className="p-3">
                  <div className="flex gap-4">
                    <HarvestImage harvest={h} className="h-24 w-24 shrink-0 rounded-2xl" iconSize="h-8 w-8" />
                    <div className="min-w-0 flex-1 py-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-ink-900">{h.crop_name}</p>
                        <Link to={`/farmer/listings/${h.id}/edit`} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-cream-100 px-3 py-1 text-xs font-semibold text-forest-900 hover:bg-cream-200"><Pencil className="h-3 w-3" />Edit</Link>
                      </div>
                      <p className="text-sm font-semibold text-forest-700">{formatNaira(h.price_per_unit)} / {unitLabel(h)}</p>
                      <div className="mt-1 flex flex-wrap gap-1.5"><Badge tone={s.tone}>{s.label}</Badge><HarvestTimingBadge harvest={h} /></div>
                      <p className="mt-1 text-xs text-ink-600">{harvestTiming(h)}</p>
                    </div>
                  </div>
                  <div className="mt-3 px-1">
                    <div className="mb-1 flex justify-between text-xs text-ink-600">
                      <span><strong className="text-ink-900">{h.quantity_reserved}</strong> reserved</span>
                      <span>{left} of {h.quantity_total} {plural(h.unit, h.quantity_total)} left</span>
                    </div>
                    <ProgressBar value={(h.quantity_reserved / h.quantity_total) * 100} />
                  </div>
                </Card>
              )
            })}
          </div>
        )}
    </div>
  )
}
