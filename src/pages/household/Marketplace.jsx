import { useMemo, useState } from 'react'
import { Search, SearchX, X } from 'lucide-react'
import { api } from '../../data/index.js'
import { useAsync } from '../../lib/useAsync.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { CATEGORIES } from '../../lib/constants.js'
import { greeting, isHarvested } from '../../lib/format.js'
import { HarvestCard } from '../../components/domain.jsx'
import { Avatar, Chips, DemoTag, EmptyState, ErrorState, SkeletonList, cx } from '../../components/ui.jsx'

const TIMING = [
  { id: 'all', label: 'All' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'harvested', label: 'Ready now' },
]

export default function Marketplace() {
  const { user } = useAuth()
  const { data, loading, error, reload } = useAsync(() => api.listHarvests(), [])
  const [category, setCategory] = useState('all')
  const [timing, setTiming] = useState('all')
  const [search, setSearch] = useState('')

  const results = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (data || [])
      .filter((h) => category === 'all' || h.category === category)
      .filter((h) => timing === 'all' || (timing === 'upcoming' ? !isHarvested(h) : isHarvested(h)))
      .filter((h) => !q || `${h.crop_name} ${h.category} ${h.farmer?.farm_name} ${h.farmer?.location}`.toLowerCase().includes(q))
  }, [data, category, timing, search])

  const counts = useMemo(() => Object.fromEntries(CATEGORIES.map((c) => [c.id, (data || []).filter((h) => c.id === 'all' || h.category === c.id).length])), [data])

  return (
    <div>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-forest-900 md:text-3xl">
            {user?.role === 'household' ? `${greeting()}, ${user.full_name.split(' ')[0]}` : 'Harvest marketplace'}
          </h1>
          <p className="mt-1 text-sm text-ink-600">{user?.role === 'household' && user.location ? `Deliver to ${user.location}` : 'Reserve bulk produce before harvest day.'}</p>
        </div>
        {user?.role === 'household' && <Avatar name={user.full_name} />}
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-forest-700" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search rice, garri, tomatoes, Ogoja…"
          aria-label="Search harvests"
          className="h-12 w-full rounded-full bg-white pl-12 pr-11 text-[15px] outline-none ring-forest-700/20 placeholder:text-ink-400 focus:ring-2"
        />
        {search && <button onClick={() => setSearch('')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-ink-400 hover:bg-cream-200"><X className="h-4 w-4" /></button>}
      </div>

      <Chips className="mt-4" options={CATEGORIES.map((c) => ({ ...c, count: data ? counts[c.id] : undefined }))} value={category} onChange={setCategory} />

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-cream-200 p-1 text-sm">
          {TIMING.map((t) => (
            <button key={t.id} onClick={() => setTiming(t.id)}
              className={cx('rounded-full px-3 py-1.5 font-medium transition', timing === t.id ? 'bg-white text-forest-900 shadow-sm' : 'text-ink-600')}>
              {t.label}
            </button>
          ))}
        </div>
        <DemoTag>Fictional farms and prices</DemoTag>
      </div>

      <h2 className="mb-3 mt-6 font-display text-lg font-bold text-forest-900">
        {timing === 'upcoming' ? 'Upcoming harvests' : timing === 'harvested' ? 'Harvested and ready' : 'Featured harvests'}
        {data && <span className="ml-2 text-sm font-medium text-ink-400">{results.length}</span>}
      </h2>

      {loading ? <SkeletonList rows={4} />
        : error ? <ErrorState message={error} onRetry={reload} />
        : results.length === 0 ? (
          <EmptyState icon={SearchX} title="No harvests match" text="Try another category or clear your search."
            action={<button onClick={() => { setSearch(''); setCategory('all'); setTiming('all') }} className="text-sm font-semibold text-forest-700">Clear filters</button>} />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {results.map((h) => <HarvestCard key={h.id} harvest={h} />)}
          </div>
        )}
    </div>
  )
}
