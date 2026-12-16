import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Home, Sprout } from 'lucide-react'
import AuthLayout from '../components/AuthLayout.jsx'
import { Button, Field, InlineError, cx, inputClass } from '../components/ui.jsx'
import { useAuth, homeFor } from '../context/AuthContext.jsx'
import { normalisePhone } from '../lib/format.js'

const schema = z.object({
  role: z.enum(['household', 'farmer']),
  full_name: z.string().trim().min(3, 'Enter your full name'),
  phone: z.string().refine((v) => normalisePhone(v).length === 13, 'Enter a valid Nigerian phone number, e.g. 0801 234 5678'),
  location: z.string().trim().min(3, 'Enter your area and city, e.g. State Housing, Calabar'),
  farm_name: z.string().optional(),
  password: z.string().min(6, 'Use at least 6 characters'),
}).refine((v) => v.role !== 'farmer' || (v.farm_name || '').trim().length >= 3, { path: ['farm_name'], message: 'Enter your farm name' })

export default function Register() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [error, setError] = useState('')
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { role: params.get('role') === 'farmer' ? 'farmer' : 'household', full_name: '', phone: '', location: '', farm_name: '', password: '' },
  })
  const role = watch('role')

  const onSubmit = async (values) => {
    setError('')
    try {
      const u = await signUp(values)
      navigate(u.role === 'farmer' ? '/farmer?welcome=1' : homeFor(u.role), { replace: true })
    } catch (e) { setError(e.message) }
  }

  const RoleCard = ({ id, icon: Icon, title, text }) => (
    <button type="button" onClick={() => setValue('role', id)} aria-pressed={role === id}
      className={cx('rounded-3xl bg-white p-4 text-left transition', role === id ? 'ring-2 ring-forest-700' : 'hover:bg-cream-50')}>
      <Icon className="h-5 w-5 text-forest-700" />
      <p className="mt-2 font-semibold text-ink-900">{title}</p>
      <p className="text-sm text-ink-600">{text}</p>
    </button>
  )

  return (
    <AuthLayout>
      <h1 className="font-display text-3xl font-bold text-forest-900">Create your account</h1>
      <p className="mt-1 text-ink-600">Choose how you'll use Harvesta.</p>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-3">
          <RoleCard id="household" icon={Home} title="Household" text="Reserve bulk food for your home." />
          <RoleCard id="farmer" icon={Sprout} title="Farmer" text="List your harvest for households." />
        </div>
        <Field label="Full name" error={errors.full_name?.message} htmlFor="full_name">
          <input id="full_name" autoComplete="name" className={inputClass} placeholder="e.g. Adaeze Okonkwo" {...register('full_name')} />
        </Field>
        <Field label="Phone number" error={errors.phone?.message} htmlFor="phone">
          <input id="phone" type="tel" autoComplete="tel" className={inputClass} placeholder="0801 234 5678" {...register('phone')} />
        </Field>
        {role === 'farmer' && (
          <Field label="Farm name" error={errors.farm_name?.message} htmlFor="farm_name">
            <input id="farm_name" className={inputClass} placeholder="e.g. Musa Okafor Farms" {...register('farm_name')} />
          </Field>
        )}
        <Field label={role === 'farmer' ? 'Farm location' : 'Delivery area'} error={errors.location?.message} htmlFor="location">
          <input id="location" className={inputClass} placeholder={role === 'farmer' ? 'e.g. Ogoja, Cross River State' : 'e.g. State Housing, Calabar'} {...register('location')} />
        </Field>
        <Field label="Password" error={errors.password?.message} htmlFor="password">
          <input id="password" type="password" autoComplete="new-password" className={inputClass} {...register('password')} />
        </Field>
        {role === 'farmer' && <p className="rounded-2xl bg-forest-50 px-4 py-3 text-sm text-forest-800">New farms start as <strong>pending verification</strong>. You can list harvests straight away; listings appear to households once approved.</p>}
        <InlineError>{error}</InlineError>
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>Create {role} account</Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-600">Already have an account? <Link to="/login" className="font-semibold text-forest-700">Sign in</Link></p>
    </AuthLayout>
  )
}
