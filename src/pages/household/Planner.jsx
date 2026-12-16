import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Info, PiggyBank, Plus, Trash2 } from 'lucide-react'
import { api } from '../../data/index.js'
import { useAsync } from '../../lib/useAsync.js'
import { formatDate, formatNaira } from '../../lib/format.js'
import { unitLabel } from '../../components/domain.jsx'
import { Button, Card, DemoTag, ErrorState, Field, InlineError, LoadingState, PageTitle, inputClass } from '../../components/ui.jsx'

const money = z.coerce.number({ message: 'Enter an amount' }).positive('Enter an amount above ₦0').max(100_000_000, 'That amount is too large')

export default function Planner() {
  const basket = useAsync(() => api.getMyBasket(), [])
  const harvests = useAsync(() => api.listHarvests(), [])
  if (basket.loading) return <LoadingState label="Loading your food plan…" />
  if (basket.error) return <ErrorState message={basket.error} onRetry={basket.reload} />
  const set = (b) => basket.setData(b)
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Food Budget Planner" subtitle="Plan your next bulk food purchase before harvest." />
      <p className="mb-5 flex items-start gap-2 rounded-2xl bg-gold-100 px-4 py-3 text-sm text-[#6B4E10]">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        This is a planning tracker, not a wallet. Harvesta does not hold your money. "Set aside" amounts are notes you record for yourself.
      </p>
      {basket.data ? <PlanView basket={basket.data} harvests={harvests.data || []} onChange={set} /> : <CreatePlan onCreated={set} />}
    </div>
  )
}

function CreatePlan({ onCreated }) {
  const [error, setError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(z.object({ name: z.string().trim().min(3, 'Give your plan a name'), target_amount: money })),
    defaultValues: { name: 'Next month food plan', target_amount: 200000 },
  })
  const submit = async (v) => { setError(''); try { onCreated(await api.saveBasket(v)) } catch (e) { setError(e.message) } }
  return (
    <Card className="p-6">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-100"><PiggyBank className="h-6 w-6 text-forest-700" /></span>
      <h2 className="mt-4 font-display text-xl font-bold text-forest-900">Start a food plan</h2>
      <p className="mt-1 text-sm text-ink-600">Set a budget for your next bulk purchase, add the harvests you want, and track how much you've put aside.</p>
      <form onSubmit={handleSubmit(submit)} className="mt-5 space-y-4" noValidate>
        <Field label="Plan name" error={errors.name?.message}><input className={inputClass} {...register('name')} /></Field>
        <Field label="Budget target (₦)" error={errors.target_amount?.message}><input inputMode="numeric" className={inputClass} {...register('target_amount')} /></Field>
        <InlineError>{error}</InlineError>
        <Button type="submit" loading={isSubmitting} className="w-full">Create plan</Button>
      </form>
    </Card>
  )
}

function PlanView({ basket, harvests, onChange }) {
  const planned = basket.items.reduce((s, i) => s + i.quantity * i.unit_price, 0)
  const pct = basket.target_amount > 0 ? (basket.funded_amount / basket.target_amount) * 100 : 0
  const left = Math.max(0, basket.target_amount - basket.funded_amount)
  const [editing, setEditing] = useState(false)
  return (
    <div className="space-y-4">
      <Card className="bg-forest-900 p-6 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm text-white/70">Your plan</p>
            <h2 className="font-display text-xl font-bold">{basket.name}</h2>
          </div>
          <button onClick={() => setEditing((e) => !e)} className="rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold hover:bg-white/20">{editing ? 'Close' : 'Edit'}</button>
        </div>
        <div className="mt-5 flex items-end justify-between">
          <div>
            <p className="text-sm text-white/70">Set aside so far</p>
            <p className="font-display text-3xl font-bold" data-testid="funded">{formatNaira(basket.funded_amount)}</p>
          </div>
          <p className="text-right text-sm text-white/70">of {formatNaira(basket.target_amount)}<br /><span className="font-semibold text-gold-500">{Math.round(pct)}% of target</span></p>
        </div>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-gold-500 transition-all" style={{ width: `${Math.min(100, pct)}%` }} /></div>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-2xl bg-white/10 p-3"><p className="text-white/70">Still to set aside</p><p className="font-semibold">{formatNaira(left)}</p></div>
          <div className="rounded-2xl bg-white/10 p-3"><p className="text-white/70">Planned items cost</p><p className="font-semibold">{formatNaira(planned)}</p></div>
        </div>
        {planned > basket.target_amount && <p className="mt-3 text-sm text-gold-500">Your planned items cost {formatNaira(planned - basket.target_amount)} more than your target.</p>}
        {editing && <EditPlan basket={basket} onSaved={(b) => { onChange(b); setEditing(false) }} />}
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-forest-900">Planned food</h3>
          <DemoTag>Demo prices</DemoTag>
        </div>
        {basket.items.length === 0 ? <p className="mt-3 text-sm text-ink-600">No items yet. Add a harvest below.</p> : (
          <ul className="mt-3 divide-y divide-cream-200">
            {basket.items.map((i) => <PlanItem key={i.id} item={i} onChange={onChange} />)}
          </ul>
        )}
        <AddItem harvests={harvests} onAdded={onChange} />
      </Card>

      <Card>
        <h3 className="font-display text-lg font-bold text-forest-900">Money set aside</h3>
        <p className="text-sm text-ink-600">Record what you've saved toward this plan.</p>
        <AddContribution onAdded={onChange} />
        {basket.contributions.length > 0 && (
          <ul className="mt-4 divide-y divide-cream-200">
            {basket.contributions.map((c) => (
              <li key={c.id} className="flex items-center justify-between py-2.5 text-sm">
                <span><span className="font-medium text-ink-900">{c.note || 'Set aside'}</span><span className="ml-2 text-ink-400">{formatDate(c.created_at)}</span></span>
                <span className="font-semibold text-forest-700">+{formatNaira(c.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

function EditPlan({ basket, onSaved }) {
  const [error, setError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(z.object({ name: z.string().trim().min(3, 'Give your plan a name'), target_amount: money })),
    defaultValues: { name: basket.name, target_amount: basket.target_amount },
  })
  const submit = async (v) => { setError(''); try { onSaved(await api.saveBasket(v)) } catch (e) { setError(e.message) } }
  return (
    <form onSubmit={handleSubmit(submit)} className="mt-5 space-y-3 rounded-2xl bg-white p-4 text-ink-900" noValidate>
      <Field label="Plan name" error={errors.name?.message}><input className={inputClass} {...register('name')} /></Field>
      <Field label="Budget target (₦)" error={errors.target_amount?.message}><input inputMode="numeric" className={inputClass} {...register('target_amount')} /></Field>
      <InlineError>{error}</InlineError>
      <Button type="submit" size="sm" loading={isSubmitting}>Save plan</Button>
    </form>
  )
}

function PlanItem({ item, onChange }) {
  const [busy, setBusy] = useState(false)
  const remove = async () => { setBusy(true); try { onChange(await api.removeBasketItem(item.id)) } finally { setBusy(false) } }
  return (
    <li className="flex items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-medium text-ink-900">{item.name}</p>
        <p className="text-sm text-ink-600">{item.quantity} × {formatNaira(item.unit_price)}{item.harvest_id && <> · <Link to={`/market/${item.harvest_id}`} className="font-semibold text-forest-700">Reserve</Link></>}</p>
      </div>
      <p className="font-semibold text-ink-900">{formatNaira(item.quantity * item.unit_price)}</p>
      <button onClick={remove} disabled={busy} aria-label={`Remove ${item.name}`} className="rounded-full p-2 text-ink-400 hover:bg-red-50 hover:text-red-700"><Trash2 className="h-4 w-4" /></button>
    </li>
  )
}

function AddItem({ harvests, onAdded }) {
  const [source, setSource] = useState('')
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [qty, setQty] = useState(1)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const pick = (id) => {
    setSource(id)
    const h = harvests.find((x) => x.id === id)
    if (h) { setName(h.crop_name); setPrice(String(h.price_per_unit)) } else { setName(''); setPrice('') }
  }
  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (name.trim().length < 2) return setError('Choose a harvest or type an item name.')
    if (!(Number(price) > 0)) return setError('Enter a price above ₦0.')
    if (!(Number(qty) >= 1)) return setError('Quantity must be at least 1.')
    setBusy(true)
    try {
      onAdded(await api.addBasketItem({ harvest_id: source || null, name, quantity: qty, unit_price: price }))
      pick(''); setQty(1)
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="mt-4 space-y-3 rounded-2xl bg-cream-100 p-4">
      <p className="text-sm font-semibold text-ink-900">Add to plan</p>
      <select value={source} onChange={(e) => pick(e.target.value)} className={inputClass} aria-label="Choose a harvest">
        <option value="">Custom item (not on Harvesta)</option>
        {harvests.map((h) => <option key={h.id} value={h.id}>{h.crop_name} · {formatNaira(h.price_per_unit)} / {unitLabel(h)}</option>)}
      </select>
      <div className="grid grid-cols-[minmax(0,1fr)_6.5rem_4rem] gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Item name" disabled={!!source} className={inputClass} aria-label="Item name" />
        <input value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ''))} placeholder="₦ price" inputMode="numeric" disabled={!!source} className={inputClass} aria-label="Price" />
        <input value={qty} onChange={(e) => setQty(Number(e.target.value.replace(/\D/g, '')) || '')} inputMode="numeric" className={`${inputClass} px-2 text-center`} aria-label="Quantity" />
      </div>
      <InlineError>{error}</InlineError>
      <Button type="submit" size="sm" variant="dark" loading={busy}><Plus className="h-4 w-4" />Add item</Button>
    </form>
  )
}

function AddContribution({ onAdded }) {
  const [error, setError] = useState('')
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(z.object({ amount: money, note: z.string().max(60).optional() })),
    defaultValues: { amount: '', note: '' },
  })
  const submit = async (v) => { setError(''); try { onAdded(await api.addContribution(v)); reset() } catch (e) { setError(e.message) } }
  return (
    <form onSubmit={handleSubmit(submit)} className="mt-4 grid gap-2 sm:grid-cols-[10rem_1fr_auto]" noValidate>
      <div>
        <input inputMode="numeric" placeholder="₦ amount" className={inputClass} aria-label="Amount set aside" {...register('amount')} />
        {errors.amount && <p className="mt-1 text-xs text-red-700">{errors.amount.message}</p>}
      </div>
      <input placeholder="Note, e.g. December salary" className={inputClass} aria-label="Note" {...register('note')} />
      <Button type="submit" variant="primary" loading={isSubmitting} className="h-12">Record</Button>
      {error && <div className="sm:col-span-3"><InlineError>{error}</InlineError></div>}
    </form>
  )
}
