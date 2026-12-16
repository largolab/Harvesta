import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Sprout } from 'lucide-react'
import { api } from '../../data/index.js'
import { useAsync } from '../../lib/useAsync.js'
import { formatNaira, harvestTiming, plural } from '../../lib/format.js'
import { unitLabel } from '../../components/domain.jsx'
import { Badge, Button, Card, Chips, EmptyState, ErrorState, HarvestImage, InlineError, PageTitle, SkeletonList } from '../../components/ui.jsx'

const TONE = { approved: ['green', 'Live'], pending_review: ['gold', 'Awaiting review'], rejected: ['red', 'Rejected'] }

export default function AdminListings() {
  const { data, loading, error, reload, setData } = useAsync(() => api.listHarvestsAdmin(), [])
  const [filter, setFilter] = useState('pending_review')
  const list = (data || []).filter((h) => filter === 'all' || h.status === filter)
  const count = (s) => (data || []).filter((h) => s === 'all' || h.status === s).length
  const opts = [['pending_review', 'Awaiting review'], ['approved', 'Live'], ['rejected', 'Rejected'], ['all', 'All']]
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Listing approvals" subtitle="Approved listings appear in the household marketplace." />
      <Chips value={filter} onChange={setFilter} options={opts.map(([id, label]) => ({ id, label, count: data ? count(id) : undefined }))} />
      <div className="mt-4 space-y-3">
        {loading ? <SkeletonList rows={3} /> : error ? <ErrorState message={error} onRetry={reload} />
          : list.length === 0 ? <EmptyState icon={Sprout} title="Nothing to review" text="No listings in this list." />
          : list.map((h) => <ListingRow key={h.id} harvest={h} onChange={(n) => setData((all) => all.map((x) => (x.id === n.id ? { ...x, status: n.status } : x)))} />)}
      </div>
    </div>
  )
}

function ListingRow({ harvest: h, onChange }) {
  const [busy, setBusy] = useState(null)
  const [err, setErr] = useState('')
  const set = async (status) => { setBusy(status); setErr(''); try { onChange(await api.setHarvestStatus(h.id, status)) } catch (e) { setErr(e.message) } finally { setBusy(null) } }
  const [tone, label] = TONE[h.status]
  return (
    <Card className="p-3">
      <div className="flex gap-4">
        <HarvestImage harvest={h} className="h-20 w-20 shrink-0 rounded-2xl" iconSize="h-7 w-7" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-ink-900">{h.crop_name}</p>
            <Badge tone={tone}>{label}</Badge>
          </div>
          <p className="text-sm text-ink-600">{h.farmer?.farm_name} · {h.farmer?.location} {h.farmer?.verification_status !== 'verified' && <Badge tone="grey" className="ml-1">Farm unverified</Badge>}</p>
          <p className="text-sm text-ink-900">{formatNaira(h.price_per_unit)} per {unitLabel(h)}, {h.quantity_total} {plural(h.unit, h.quantity_total)}</p>
          <p className="text-xs text-ink-400">{harvestTiming(h)} · {h.quantity_reserved} reserved</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap justify-end gap-2 px-1">
        {h.status === 'approved' && <Link to={`/market/${h.id}`} className="inline-flex h-9 items-center rounded-full px-4 text-sm font-semibold text-forest-700 hover:bg-forest-50">View in market</Link>}
        {h.status !== 'rejected' && <Button size="sm" variant="secondary" onClick={() => set('rejected')} loading={busy === 'rejected'} disabled={!!busy}>{h.status === 'approved' ? 'Unpublish' : 'Reject'}</Button>}
        {h.status !== 'approved' && <Button size="sm" onClick={() => set('approved')} loading={busy === 'approved'} disabled={!!busy}>Approve</Button>}
      </div>
      {err && <div className="mt-3"><InlineError>{err}</InlineError></div>}
    </Card>
  )
}
