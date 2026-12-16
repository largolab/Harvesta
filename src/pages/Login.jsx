import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Home, Sprout } from 'lucide-react'
import AuthLayout from '../components/AuthLayout.jsx'
import { Button, Field, InlineError, inputClass } from '../components/ui.jsx'
import { useAuth, homeFor } from '../context/AuthContext.jsx'
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '../data/seed.js'
import { displayPhone, normalisePhone } from '../lib/format.js'

const schema = z.object({
  phone: z.string().refine((v) => normalisePhone(v).length === 13, 'Enter a valid Nigerian phone number, e.g. 0801 234 5678'),
  password: z.string().min(1, 'Enter your password'),
})

export default function Login() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [error, setError] = useState('')
  const [showReset, setShowReset] = useState(false)
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { phone: '', password: '' } })

  const finish = (u) => {
    const next = params.get('next')
    const allowed = next && (u.role === 'household' ? !next.startsWith('/farmer') && !next.startsWith('/admin') : next.startsWith(homeFor(u.role)))
    navigate(allowed ? next : homeFor(u.role), { replace: true })
  }
  const onSubmit = async (values) => {
    setError('')
    try { finish(await signIn(values)) } catch (e) { setError(e.message) }
  }
  const quick = (acc) => {
    setValue('phone', displayPhone(acc.phone))
    setValue('password', DEMO_PASSWORD)
    handleSubmit(onSubmit)()
  }

  return (
    <AuthLayout>
      <h1 className="font-display text-3xl font-bold text-forest-900">Welcome back</h1>
      <p className="mt-1 text-ink-600">Sign in to reserve fresh harvests.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
        <Field label="Phone number" error={errors.phone?.message} htmlFor="phone">
          <input id="phone" type="tel" autoComplete="tel" placeholder="+234 801 234 5678" className={inputClass} {...register('phone')} />
        </Field>
        <Field label="Password" error={errors.password?.message} htmlFor="password">
          <input id="password" type="password" autoComplete="current-password" placeholder="••••••••" className={inputClass} {...register('password')} />
        </Field>
        <div className="text-right">
          <button type="button" onClick={() => setShowReset((s) => !s)} className="text-sm font-semibold text-forest-700">Forgot password?</button>
          {showReset && <p className="mt-2 rounded-2xl bg-gold-100 px-4 py-3 text-left text-sm text-[#6B4E10]">Password reset by SMS is not part of this demo. Demo accounts use the password <strong>{DEMO_PASSWORD}</strong>.</p>}
        </div>
        <InlineError>{error}</InlineError>
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>Sign in</Button>
      </form>

      <div className="mt-6 rounded-3xl bg-white p-4">
        <p className="text-sm font-semibold text-ink-900">Demo accounts · one tap</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {DEMO_ACCOUNTS.map((a) => (
            <button key={a.id} type="button" onClick={() => quick(a)} disabled={isSubmitting}
              className="rounded-full bg-cream-100 px-3 py-1.5 text-sm font-medium text-forest-900 hover:bg-forest-100">
              {a.label} <span className="text-ink-400">· {a.role}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="mt-8 text-sm font-semibold text-ink-900">New to HARVESTA?</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Link to="/register?role=household" className="rounded-3xl bg-white p-4 transition hover:ring-2 hover:ring-forest-700">
          <Home className="h-5 w-5 text-forest-700" />
          <p className="mt-2 font-semibold text-ink-900">Household</p>
          <p className="text-sm text-ink-600">Reserve bulk food for your home.</p>
        </Link>
        <Link to="/register?role=farmer" className="rounded-3xl bg-white p-4 transition hover:ring-2 hover:ring-forest-700">
          <Sprout className="h-5 w-5 text-forest-700" />
          <p className="mt-2 font-semibold text-ink-900">Farmer</p>
          <p className="text-sm text-ink-600">List your harvest for households.</p>
        </Link>
      </div>
      <p className="mt-6 text-center text-xs text-ink-400">By continuing you agree to HARVESTA's terms. Demo build: no real payments.</p>
    </AuthLayout>
  )
}
