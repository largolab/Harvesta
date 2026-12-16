import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Info, MapPin, PackageCheck, ShieldCheck, Truck } from 'lucide-react'
import { api } from '../../data/index.js'
import { useAsync } from '../../lib/useAsync.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { COLLECTION_HUBS } from '../../lib/constants.js'
import { formatLongDate, formatNaira, harvestTiming, isHarvested, plural, remaining } from '../../lib/format.js'
import { HarvestTimingBadge, unitLabel } from '../../components/domain.jsx'
import { Avatar, Badge, Button, Card, DemoTag, EmptyState, ErrorState, HarvestImage, InlineError, LoadingState, QuantityStepper, cx, inputClass } from '../../components/ui.jsx'

export default function HarvestDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data: harvest, loading, error, reload } = useAsync(() => api.getHarvest(id), [id])

  const [qty, setQty] = useState(1)
  const [fulfilment, setFulfilment] = useState('collection')
  const [hub, setHub] = useState(COLLECTION_HUBS[0])
  const [address, setAddress] = useState(user?.location || '')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  useEffect(() => { if (user?.location) setAddress((a) => a || user.location) }, [user])

  if (loading) return <LoadingState label="Loading harvest…" />
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!harvest) return <EmptyState title="Harvest not found" text="This listing may have been removed or is still awaiting review." action={<Link to="/market" className="font-semibold text-forest-700">Back to market</Link>} />

  const left = remaining(harvest)
  const soldOut = left === 0
  const quantity = Math.min(Math.max(qty, 1), Math.max(left, 1))
  const total = quantity * harvest.price_per_unit
  const isHousehold = user?.role === 'household'
  const detail = fulfilment === 'collection' ? hub : address.trim()

  const reserve = async () => {
    if (!user) return navigate(`/login?next=/market/${harvest.id}`)
    setSubmitError('')
    if (!detail) return setSubmitError('Enter a delivery address.')
    if (quantity > left) return setSubmitError(`Only ${left} left.`)
    setSubmitting(true)
    try {
      const order = await api.createReservation({ harvest_id: harvest.id, quantity, fulfilment, fulfilment_detail: detail })
      navigate(`/reserved/${order.id}`, { replace: true })
    } catch (e) {
      setSubmitError(e.message)
      reload(true) // stock may have changed
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="-mx-4 -mt-5 md:mx-0 md:mt-0">
      <div className="grid md:grid-cols-2 md:gap-8">
        <div className="relative md:sticky md:top-24 md:self-start">
          <HarvestImage harvest={harvest} className="h-72 w-full md:h-[30rem] md:rounded-[2rem]" iconSize="h-20 w-20" />
          <button onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/market'))} aria-label="Back"
            className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-forest-900 shadow-sm">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="absolute right-4 top-4"><HarvestTimingBadge harvest={harvest} /></div>
        </div>

        <div className="relative -mt-6 rounded-t-[2rem] bg-white px-5 pb-8 pt-6 md:mt-0 md:rounded-[2rem] md:p-8">
          <h1 className="font-display text-2xl font-bold text-forest-900 md:text-3xl">{harvest.crop_name}</h1>

          <div className="mt-4 flex items-center gap-3">
            <Avatar name={harvest.farmer?.farm_name} />
            <div>
              <p className="font-semibold text-ink-900">{harvest.farmer?.farm_name}</p>
              <p className="text-sm text-ink-600">{harvest.farmer?.location}, {harvestTiming(harvest).replace(/^./, (c) => c.toLowerCase())}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {harvest.farmer?.verification_status === 'verified'
              ? <Badge tone="green"><ShieldCheck className="h-3.5 w-3.5" />Verified farmer</Badge>
              : <Badge tone="grey">Verification pending</Badge>}
            <DemoTag>Demo listing</DemoTag>
          </div>

          <p className="mt-5 font-display text-3xl font-bold text-forest-700">{formatNaira(harvest.price_per_unit)}</p>
          <p className="text-sm text-ink-600">
            per {unitLabel(harvest)} · {soldOut ? <span className="font-semibold text-red-700">fully reserved</span> : `${left} ${plural(harvest.unit, left)} left`}
            {harvest.quantity_reserved > 0 && ` · ${harvest.quantity_reserved} already reserved`}
          </p>

          {harvest.description && <p className="mt-4 text-[15px] leading-relaxed text-ink-600">{harvest.description}</p>}

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-cream-100 p-3">
              <p className="flex items-center gap-1.5 text-xs text-ink-600"><CalendarDays className="h-3.5 w-3.5" />{isHarvested(harvest) ? 'Harvested on' : 'Expected harvest'}</p>
              <p className="mt-1 font-semibold text-ink-900">{formatLongDate(harvest.harvest_date)}</p>
            </div>
            <div className="rounded-2xl bg-cream-100 p-3">
              <p className="flex items-center gap-1.5 text-xs text-ink-600"><MapPin className="h-3.5 w-3.5" />Farm location</p>
              <p className="mt-1 font-semibold text-ink-900">{harvest.farmer?.location}</p>
            </div>
          </div>

          {soldOut ? (
            <div className="mt-6 rounded-2xl bg-cream-100 p-4 text-sm text-ink-600">Every {harvest.unit} of this harvest has been reserved. <Link to="/market" className="font-semibold text-forest-700">Browse other harvests</Link></div>
          ) : (
            <>
              <div className="mt-6">
                <p className="mb-2 text-sm font-semibold text-ink-900">Quantity</p>
                <QuantityStepper value={qty} onChange={setQty} min={1} max={left} unitLabel={plural(harvest.unit, quantity)} />
                {qty >= left && <p className="mt-2 text-xs text-[#8A6516]">That's all that's left of this harvest.</p>}
              </div>

              <div className="mt-6">
                <p className="mb-2 text-sm font-semibold text-ink-900">How do you want it?</p>
                <div className="grid grid-cols-2 gap-2">
                  {[{ id: 'collection', label: 'Collect at hub', icon: PackageCheck }, { id: 'delivery', label: 'Home delivery', icon: Truck }].map((o) => (
                    <button key={o.id} type="button" onClick={() => setFulfilment(o.id)} aria-pressed={fulfilment === o.id}
                      className={cx('flex items-center gap-2 rounded-2xl border p-3 text-sm font-semibold transition', fulfilment === o.id ? 'border-forest-700 bg-forest-50 text-forest-900' : 'border-cream-300 text-ink-600')}>
                      <o.icon className="h-4 w-4" />{o.label}
                    </button>
                  ))}
                </div>
                {fulfilment === 'collection' ? (
                  <select value={hub} onChange={(e) => setHub(e.target.value)} className={cx(inputClass, 'mt-3')} aria-label="Collection hub">
                    {COLLECTION_HUBS.map((h) => <option key={h}>{h}</option>)}
                  </select>
                ) : (
                  <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Delivery address, e.g. 14 Marian Road, Calabar" className={cx(inputClass, 'mt-3')} aria-label="Delivery address" />
                )}
              </div>

              <div className="mt-6 flex items-center justify-between rounded-2xl bg-forest-100 px-4 py-4">
                <div>
                  <p className="text-sm text-forest-800">Reservation total</p>
                  <p className="text-xs text-forest-800/70">{quantity} × {formatNaira(harvest.price_per_unit)}</p>
                </div>
                <p className="font-display text-2xl font-bold text-forest-700" data-testid="reservation-total">{formatNaira(total)}</p>
              </div>

              <div className="mt-4"><InlineError>{submitError}</InlineError></div>

              {user && !isHousehold ? (
                <p className="mt-4 rounded-2xl bg-cream-100 px-4 py-3 text-sm text-ink-600">You're signed in as a {user.role}. Switch to a household account to reserve.</p>
              ) : (
                <Button size="lg" className="mt-4 w-full" onClick={reserve} loading={submitting}>
                  {user ? 'Reserve harvest' : 'Sign in to reserve'}
                </Button>
              )}
              <p className="mt-3 flex items-start gap-2 text-xs text-ink-600">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                This is a reservation, not a payment. Nothing is charged in this demo. The farmer confirms before harvest; payment terms would be agreed with a licensed provider before any money moves.
              </p>
            </>
          )}

          {harvest.farmer?.bio && (
            <Card className="mt-6 bg-cream-100 shadow-none">
              <p className="text-sm font-semibold text-ink-900">About {harvest.farmer.farm_name}</p>
              <p className="mt-1 text-sm text-ink-600">{harvest.farmer.bio}</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
