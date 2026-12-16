import { useState } from 'react'
import { Users } from 'lucide-react'
import { api } from '../../data/index.js'
import { useAsync } from '../../lib/useAsync.js'
import { displayPhone, formatDate } from '../../lib/format.js'
import { Avatar, Badge, Button, Card, Chips, EmptyState, ErrorState, InlineError, PageTitle, SkeletonList } from '../../components/ui.jsx'

const TONE = { verified: ['green', 'Verified'], pending: ['gold', 'Pending'], rejected: ['red', 'Rejected'] }

export default function AdminFarmers() {
  const { data, loading, error, reload, setData } = useAsync(() => api.listFarmersAdmin(), [])
  const [filter, setFilter] = useState('pending')
  const list = (data || []).filter((f) => filter === 'all' || f.verification_status === filter)
  const count = (s) => (data || []).filter((f) => s === 'all' || f.verification_status === s).length
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Farmer verification" subtitle="Verify farms before their badge shows to households." />
      <Chips value={filter} onChange={setFilter} options={['pending', 'verified', 'rejected', 'all'].map((s) => ({ id: s, label: s[0].toUpperCase() + s.slice(1), count: data ? count(s) : undefined }))} />
      <div className="mt-4 space-y-3">
        {loading ? <SkeletonList rows={3} /> : error ? <ErrorState message={error} onRetry={reload} />
          : list.length === 0 ? <EmptyState icon={Users} title="Queue is clear" text="No farmers in this list." />
          : list.map((f) => <FarmerRow key={f.id} farmer={f} onChange={(n) => setData((all) => all.map((x) => (x.id === n.id ? { ...x, ...n } : x)))} />)}
      </div>
    </div>
  )
}

function FarmerRow({ farmer, onChange }) {
  const [busy, setBusy] = useState(null)
  const [err, setErr] = useState('')
  const set = async (status) => { setBusy(status); setErr(''); try { onChange(await api.setFarmerVerification(farmer.id, status)) } catch (e) { setErr(e.message) } finally { setBusy(null) } }
  const [tone, label] = TONE[farmer.verification_status]
  return (
    <Card>
      <div className="flex items-start gap-3">
        <Avatar name={farmer.farm_name} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink-900">{farmer.farm_name}</p>
          <p className="text-sm text-ink-600">{farmer.owner_name} · {farmer.location}</p>
          <p className="text-xs text-ink-400">{displayPhone(farmer.phone)} · joined {formatDate(farmer.created_at)} · {farmer.listings} listing{farmer.listings === 1 ? '' : 's'}</p>
        </div>
        <Badge tone={tone}>{label}</Badge>
      </div>
      {farmer.bio && <p className="mt-3 text-sm text-ink-600">{farmer.bio}</p>}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        {farmer.verification_status !== 'rejected' && <Button size="sm" variant="secondary" onClick={() => set('rejected')} loading={busy === 'rejected'} disabled={!!busy}>{farmer.verification_status === 'verified' ? 'Revoke' : 'Reject'}</Button>}
        {farmer.verification_status !== 'verified' && <Button size="sm" onClick={() => set('verified')} loading={busy === 'verified'} disabled={!!busy}>Approve</Button>}
      </div>
      {err && <div className="mt-3"><InlineError>{err}</InlineError></div>}
    </Card>
  )
}
