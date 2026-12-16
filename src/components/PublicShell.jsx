import { Link, Outlet } from 'react-router-dom'
import { useAuth, homeFor } from '../context/AuthContext.jsx'
import AppShell, { DemoBanner } from './AppShell.jsx'
import { Logo } from './ui.jsx'

// Marketplace is open to everyone. Signed-in households get their normal app shell.
export default function MarketShell() {
  const { user, ready } = useAuth()
  if (ready && user?.role === 'household') return <AppShell />
  return (
    <div className="min-h-screen">
      <DemoBanner />
      <header className="sticky top-0 z-30 border-b border-cream-200 bg-cream-100/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 md:h-16 md:px-6">
          <Link to="/"><Logo /></Link>
          {user ? (
            <Link to={homeFor(user.role)} className="rounded-full bg-forest-700 px-4 py-2 text-sm font-semibold text-white">My dashboard</Link>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="rounded-full px-4 py-2 text-sm font-semibold text-forest-700 hover:bg-cream-200">Sign in</Link>
              <Link to="/register" className="rounded-full bg-forest-700 px-4 py-2 text-sm font-semibold text-white">Join</Link>
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-12 pt-5 md:px-6 md:pt-8"><Outlet /></main>
    </div>
  )
}
