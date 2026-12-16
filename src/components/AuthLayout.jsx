import { Link } from 'react-router-dom'
import { DemoBanner } from './AppShell.jsx'
import { Logo } from './ui.jsx'

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-cream-100">
      <DemoBanner />
      <div className="mx-auto grid min-h-[calc(100vh-30px)] max-w-6xl md:grid-cols-2 md:gap-10 md:px-6 md:py-10">
        <div className="relative hidden overflow-hidden rounded-[2.5rem] bg-forest-900 md:block">
          <img src="/images/hero-basket.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-950/40 to-transparent" />
          <div className="absolute bottom-0 p-10 text-white">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-gold-500">Your food. Planned before harvest.</p>
            <p className="mt-3 font-display text-3xl font-bold leading-tight">Reserve bulk harvests from Nigerian farms before harvest day.</p>
          </div>
        </div>
        <div className="flex flex-col px-5 py-6 md:justify-center md:px-4">
          <Link to="/" className="mb-8"><Logo /></Link>
          {children}
        </div>
      </div>
    </div>
  )
}
