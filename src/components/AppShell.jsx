import { useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { BarChart3, ClipboardList, Home, LayoutDashboard, LogOut, Package, PiggyBank, Repeat, Sprout, User, Users, X } from 'lucide-react'
import { useAuth, homeFor } from '../context/AuthContext.jsx'
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '../data/seed.js'
import { Avatar, Logo, LoadingState, cx } from './ui.jsx'

const NAV = {
  household: [
    { to: '/market', label: 'Market', icon: Home, end: false },
    { to: '/orders', label: 'Orders', icon: Package },
    { to: '/planner', label: 'Planner', icon: PiggyBank },
    { to: '/profile', label: 'Profile', icon: User },
  ],
  farmer: [
    { to: '/farmer', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/farmer/reservations', label: 'Reservations', icon: ClipboardList },
    { to: '/farmer/listings', label: 'Listings', icon: Sprout },
    { to: '/farmer/profile', label: 'Farm', icon: User },
  ],
  admin: [
    { to: '/admin', label: 'Overview', icon: BarChart3, end: true },
    { to: '/admin/farmers', label: 'Farmers', icon: Users },
    { to: '/admin/listings', label: 'Listings', icon: Sprout },
  ],
}

export function DemoBanner() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <div className="bg-forest-950 text-[12px] text-white/85">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-1.5">
          <span className="truncate">Hackathon demo · fictional farms, prices and orders · no real payments</span>
          <button onClick={() => setOpen(true)} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 font-semibold text-gold-500 hover:bg-white/20">
            <Repeat className="h-3 w-3" />Switch demo account
          </button>
        </div>
      </div>
      {open && <DemoSwitcher onClose={() => setOpen(false)} />}
    </>
  )
}

function DemoSwitcher({ onClose }) {
  const { signIn, user } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState('')
  const go = async (acc) => {
    setBusy(acc.id); setError('')
    try {
      const u = await signIn({ phone: acc.phone, password: DEMO_PASSWORD })
      onClose()
      navigate(homeFor(u.role))
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(null)
    }
  }
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-forest-950/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-t-3xl bg-cream-50 p-5 sm:rounded-3xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Switch demo account">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-forest-900">Switch demo account</h2>
            <p className="text-sm text-ink-600">Show both sides of the same reservation.</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-2 hover:bg-cream-200"><X className="h-5 w-5" /></button>
        </div>
        <div className="space-y-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button key={acc.id} onClick={() => go(acc)} disabled={!!busy}
              className={cx('flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left transition hover:bg-forest-50', user?.id === acc.id && 'ring-2 ring-forest-700')}>
              <Avatar name={acc.label} />
              <span className="flex-1">
                <span className="block font-semibold text-ink-900">{acc.label}</span>
                <span className="block text-xs text-ink-600">{acc.note}</span>
              </span>
              {busy === acc.id ? <span className="text-xs text-ink-600">Signing in…</span> : user?.id === acc.id ? <span className="text-xs font-semibold text-forest-700">Current</span> : null}
            </button>
          ))}
        </div>
        {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
        <p className="mt-4 text-xs text-ink-600">All demo accounts use the password <strong>{DEMO_PASSWORD}</strong>.</p>
      </div>
    </div>
  )
}

export function RequireRole({ role }) {
  const { user, ready } = useAuth()
  const location = useLocation()
  if (!ready) return <LoadingState />
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />
  if (user.role !== role) return <Navigate to={homeFor(user.role)} replace />
  return <Outlet />
}

export default function AppShell() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const items = NAV[user?.role] || []
  const logout = async () => { await signOut(); navigate('/') }
  return (
    <div className="min-h-screen">
      <DemoBanner />
      <header className="sticky top-0 z-30 hidden border-b border-cream-200 bg-cream-100/90 backdrop-blur md:block">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-6">
          <Link to={homeFor(user?.role)}><Logo /></Link>
          <nav className="flex gap-1">
            {items.map((it) => (
              <NavLink key={it.to} to={it.to} end={it.end}
                className={({ isActive }) => cx('rounded-full px-4 py-2 text-sm font-medium transition', isActive ? 'bg-forest-700 text-white' : 'text-ink-600 hover:bg-cream-200')}>
                {it.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <span className="text-right text-sm leading-tight">
              <span className="block font-semibold text-ink-900">{user?.full_name}</span>
              <span className="block text-xs capitalize text-ink-600">{user?.role}</span>
            </span>
            <Avatar name={user?.full_name} size="sm" />
            <button onClick={logout} className="rounded-full p-2 text-ink-600 hover:bg-cream-200" aria-label="Sign out" title="Sign out"><LogOut className="h-4 w-4" /></button>
          </div>
        </div>
      </header>

      <main className="pb-safe mx-auto max-w-6xl px-4 pt-5 md:px-6 md:pt-8">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-cream-200 bg-white/95 backdrop-blur md:hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="mx-auto flex max-w-md">
          {items.map((it) => (
            <NavLink key={it.to} to={it.to} end={it.end}
              className={({ isActive }) => cx('flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium', isActive ? 'text-forest-700' : 'text-ink-400')}>
              {({ isActive }) => (
                <>
                  <span className={cx('flex h-8 w-12 items-center justify-center rounded-full transition', isActive && 'bg-forest-100')}><it.icon className="h-5 w-5" /></span>
                  {it.label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
