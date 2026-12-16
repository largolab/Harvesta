import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ShieldCheck } from 'lucide-react'
import { api } from '../../data/index.js'
import { useAsync } from '../../lib/useAsync.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { displayPhone } from '../../lib/format.js'
import { AccountActions } from '../household/Profile.jsx'
import { Avatar, Badge, Button, Card, ErrorState, Field, InlineError, LoadingState, PageTitle, cx, inputClass } from '../../components/ui.jsx'

const schema = z.object({
  farm_name: z.string().trim().min(3, 'Enter your farm name'),
  location: z.string().trim().min(3, 'Enter the farm location'),
  bio: z.string().max(300, 'Keep it under 300 characters').optional(),
})

export default function FarmProfile() {
  const farm = useAsync(() => api.getMyFarm(), [])
  if (farm.loading) return <LoadingState />
  if (farm.error) return <ErrorState message={farm.error} onRetry={farm.reload} />
  return <FarmForm farm={farm.data} onSaved={farm.setData} />
}

function FarmForm({ farm, onSaved }) {
  const { user } = useAuth()
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { farm_name: farm.farm_name, location: farm.location, bio: farm.bio || '' } })
  const submit = async (v) => { setError(''); setSaved(false); try { onSaved(await api.updateMyFarm(v)); setSaved(true) } catch (e) { setError(e.message) } }
  const verified = farm.verification_status === 'verified'
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <PageTitle title="Farm profile" subtitle="What households see on your listings." />
      <Card className="flex items-center gap-4">
        <Avatar name={farm.farm_name} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-bold text-forest-900">{farm.farm_name}</p>
          <p className="text-sm text-ink-600">{user.full_name} · {displayPhone(user.phone)}</p>
        </div>
      </Card>
      <Card className={cx('flex items-start gap-3', verified ? 'bg-forest-50' : 'bg-gold-100')}>
        <ShieldCheck className={cx('mt-0.5 h-5 w-5', verified ? 'text-forest-700' : 'text-[#8A6516]')} />
        <div>
          <Badge tone={verified ? 'green' : farm.verification_status === 'rejected' ? 'red' : 'gold'}>{verified ? 'Verified farmer' : farm.verification_status === 'rejected' ? 'Verification declined' : 'Verification pending'}</Badge>
          <p className="mt-1 text-sm text-ink-600">{verified ? 'Households see a verified badge on your listings.' : 'The Harvesta team reviews new farms (ID and farm documents in the full product). Listings can still be approved while you wait.'}</p>
        </div>
      </Card>
      <Card>
        <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
          <Field label="Farm name" error={errors.farm_name?.message}><input className={inputClass} {...register('farm_name')} /></Field>
          <Field label="Location" error={errors.location?.message}><input className={inputClass} placeholder="Town, State" {...register('location')} /></Field>
          <Field label="About your farm" error={errors.bio?.message}><textarea rows={3} className={cx(inputClass, 'h-auto py-3')} {...register('bio')} /></Field>
          <InlineError>{error}</InlineError>
          {saved && <p className="text-sm font-medium text-forest-700">Saved.</p>}
          <Button type="submit" loading={isSubmitting}>Save farm profile</Button>
        </form>
      </Card>
      <AccountActions />
    </div>
  )
}
