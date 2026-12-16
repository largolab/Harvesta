import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, Camera, Info } from 'lucide-react'
import { api } from '../../data/index.js'
import { useAsync } from '../../lib/useAsync.js'
import { CATEGORIES, UNITS } from '../../lib/constants.js'
import { formatNaira, todayISO } from '../../lib/format.js'
import { Button, Card, EmptyState, ErrorState, Field, HarvestImage, InlineError, LoadingState, cx, inputClass } from '../../components/ui.jsx'

const offsetISO = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10) }

const makeSchema = (minQty) => z.object({
  crop_name: z.string().trim().min(3, 'Enter the produce name'),
  category: z.enum(['grains', 'tubers', 'legumes', 'vegetables', 'fruits'], { message: 'Choose a category' }),
  unit: z.string().min(1, 'Choose a unit'),
  unit_size: z.string().max(30).optional(),
  quantity_total: z.coerce.number({ message: 'Enter a quantity' }).int('Whole numbers only').min(Math.max(1, minQty), minQty > 0 ? `Households have reserved ${minQty}; total can't be lower` : 'At least 1').max(100000),
  price_per_unit: z.coerce.number({ message: 'Enter a price' }).positive('Price must be above ₦0').max(50_000_000),
  harvest_date: z.string().min(1, 'Choose the harvest date')
    .refine((d) => d >= offsetISO(-60), 'Harvest date is too far in the past')
    .refine((d) => d <= offsetISO(365), 'Harvest date must be within the next 12 months'),
  description: z.string().max(400, 'Keep it under 400 characters').optional(),
})

export default function ListingForm() {
  const { id } = useParams()
  const existing = useAsync(() => (id ? api.getHarvest(id) : Promise.resolve(null)), [id])
  if (existing.loading) return <LoadingState />
  if (existing.error) return <ErrorState message={existing.error} onRetry={existing.reload} />
  if (id && !existing.data) return <EmptyState title="Listing not found" />
  return <ListingFormInner harvest={existing.data} />
}

function ListingFormInner({ harvest }) {
  const navigate = useNavigate()
  const editing = !!harvest
  const [image, setImage] = useState(harvest?.image_url || '')
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(makeSchema(harvest?.quantity_reserved || 0)),
    defaultValues: harvest
      ? { ...harvest, unit_size: harvest.unit_size || '', description: harvest.description || '' }
      : { crop_name: '', category: 'grains', unit: 'bag', unit_size: '', quantity_total: '', price_per_unit: '', harvest_date: offsetISO(14), description: '' },
  })
  const [unit, category, qty, price, date] = watch(['unit', 'category', 'quantity_total', 'price_per_unit', 'harvest_date'])
  useEffect(() => { if (!UNITS.includes(unit)) setValue('unit', 'bag') }, [unit, setValue])

  const onPhoto = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true); setError('')
    try { setImage(await api.uploadHarvestImage(file)) } catch (err) { setError(err.message) } finally { setUploading(false); e.target.value = '' }
  }

  const onSubmit = async (values) => {
    setError('')
    try {
      await api.saveHarvest({ ...values, image_url: image }, harvest?.id)
      navigate('/farmer/listings', { state: { flash: editing ? 'Listing updated.' : 'Listing saved. Households will see it once the Harvesta team approves it.' } })
    } catch (e) { setError(e.message) }
  }

  const potential = (Number(qty) || 0) * (Number(price) || 0)

  return (
    <div className="mx-auto max-w-2xl">
      <button onClick={() => navigate(-1)} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700"><ArrowLeft className="h-4 w-4" />Back</button>
      <h1 className="font-display text-2xl font-bold text-forest-900 md:text-3xl">{editing ? 'Edit harvest' : 'Add harvest'}</h1>
      <p className="mt-1 text-sm text-ink-600">{editing ? `${harvest.quantity_reserved} already reserved by households.` : 'Listings are reviewed before households see them.'}</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5" noValidate>
        <Card className="p-3">
          <div className="relative overflow-hidden rounded-2xl">
            <HarvestImage harvest={{ image_url: image, category, crop_name: watch('crop_name') || 'Produce photo' }} className="h-52 w-full" iconSize="h-14 w-14" />
            <label className="absolute bottom-3 right-3 inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-forest-900 shadow">
              <Camera className="h-4 w-4" />{uploading ? 'Uploading…' : image ? 'Change photo' : 'Add photo'}
              <input type="file" accept="image/*" className="sr-only" onChange={onPhoto} disabled={uploading} />
            </label>
          </div>
          {!image && <p className="px-1 pt-2 text-xs text-ink-600">Optional. Without a photo, households see an illustration for the category.</p>}
        </Card>

        <Card className="space-y-4">
          <Field label="Produce name" error={errors.crop_name?.message}><input className={inputClass} placeholder="e.g. Fresh tomato crate" {...register('crop_name')} /></Field>
          <Field label="Category" error={errors.category?.message}>
            <select className={inputClass} {...register('category')}>
              {CATEGORIES.filter((c) => c.id !== 'all').map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </Field>
          <div>
            <span className="mb-1.5 block text-sm font-semibold text-ink-900">Unit</span>
            <div className="flex flex-wrap gap-2">
              {UNITS.map((u) => (
                <button type="button" key={u} onClick={() => setValue('unit', u, { shouldValidate: true })} aria-pressed={unit === u}
                  className={cx('rounded-full px-4 py-2 text-sm font-medium capitalize', unit === u ? 'bg-forest-700 text-white' : 'bg-cream-100 text-ink-900 hover:bg-cream-200')}>{u}</button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Quantity" error={errors.quantity_total?.message}><input inputMode="numeric" className={inputClass} placeholder="40" {...register('quantity_total')} /></Field>
            <Field label="Size per unit" hint="e.g. 50kg, 20kg, 10 tubers" error={errors.unit_size?.message}><input className={inputClass} placeholder="optional" {...register('unit_size')} /></Field>
          </div>
          <Field label="Price per unit (₦)" error={errors.price_per_unit?.message}><input inputMode="numeric" className={inputClass} placeholder="22500" {...register('price_per_unit')} /></Field>
          <Field label={date && date <= todayISO() ? 'Harvest date (already harvested)' : 'Expected harvest date'} error={errors.harvest_date?.message}>
            <input type="date" className={inputClass} {...register('harvest_date')} />
          </Field>
          <Field label="Description" error={errors.description?.message}><textarea rows={3} className={cx(inputClass, 'h-auto py-3')} placeholder="Variety, quality, how it's packed…" {...register('description')} /></Field>
          {potential > 0 && <p className="rounded-2xl bg-forest-50 px-4 py-3 text-sm text-forest-800">If fully reserved: <strong>{formatNaira(potential)}</strong></p>}
        </Card>

        <InlineError>{error}</InlineError>
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting} disabled={uploading}>{editing ? 'Save changes' : 'Save listing'}</Button>
        {!editing && <p className="flex items-start justify-center gap-2 text-center text-xs text-ink-600"><Info className="mt-0.5 h-3.5 w-3.5" />Households see it once it is approved, usually within 24 hours.</p>}
      </form>
    </div>
  )
}
