import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { LogOut, RotateCcw } from 'lucide-react'
import { api, isLocalMode } from '../../data/index.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { displayPhone } from '../../lib/format.js'
import { Avatar, Button, Card, Field, InlineError, PageTitle, inputClass } from '../../components/ui.jsx'

export function AccountActions() {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const reset = async () => {
    if (!window.confirm('Reset all demo data? Every reservation, listing and plan made during the demo will be replaced with the original sample data.')) return
    setBusy(true)
    await api.resetDemoData()
    await signOut()
    navigate('/login')
  }
  return (
    <Card className="space-y-3">
      <Button variant="outline" className="w-full" onClick={async () => { await signOut(); navigate('/') }}><LogOut className="h-4 w-4" />Sign out</Button>
      {isLocalMode && <Button variant="danger" className="w-full" onClick={reset} loading={busy}><RotateCcw className="h-4 w-4" />Reset demo data</Button>}
      <p className="text-center text-xs text-ink-400">Data mode: {isLocalMode ? 'local demo (saved in this browser)' : 'Supabase'}</p>
    </Card>
  )
}

export default function Profile() {
  const { user, setUser } = useAuth()
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(z.object({ full_name: z.string().trim().min(3, 'Enter your full name'), location: z.string().trim().min(3, 'Enter your delivery area') })),
    defaultValues: { full_name: user.full_name, location: user.location },
  })
  const submit = async (v) => {
    setError(''); setSaved(false)
    try { setUser(await api.updateMyProfile(v)); setSaved(true) } catch (e) { setError(e.message) }
  }
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <PageTitle title="Profile" />
      <Card className="flex items-center gap-4">
        <Avatar name={user.full_name} size="lg" />
        <div>
          <p className="font-display text-lg font-bold text-forest-900">{user.full_name}</p>
          <p className="text-sm text-ink-600">{displayPhone(user.phone)} · Household</p>
        </div>
      </Card>
      <Card>
        <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
          <Field label="Full name" error={errors.full_name?.message}><input className={inputClass} {...register('full_name')} /></Field>
          <Field label="Delivery area" error={errors.location?.message}><input className={inputClass} {...register('location')} /></Field>
          <InlineError>{error}</InlineError>
          {saved && <p className="text-sm font-medium text-forest-700">Saved.</p>}
          <Button type="submit" loading={isSubmitting}>Save changes</Button>
        </form>
      </Card>
      <AccountActions />
    </div>
  )
}
