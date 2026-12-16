import { Link } from 'react-router-dom'
import { ArrowRight, CalendarCheck, ClipboardCheck, PiggyBank, Sprout, Truck, Users } from 'lucide-react'
import { api } from '../data/index.js'
import { useAsync } from '../lib/useAsync.js'
import { useAuth, homeFor } from '../context/AuthContext.jsx'
import { DemoBanner } from '../components/AppShell.jsx'
import { HarvestCard } from '../components/domain.jsx'
import { Logo, SkeletonList, DemoTag } from '../components/ui.jsx'

const STEPS = [
  { title: "Browse this week's harvests", text: 'Farms list bulk produce before and after harvest, priced in ₦.', icon: Sprout },
  { title: 'Lock in your quantity', text: 'Reserve your share ahead of harvest. No payment is taken in this demo.', icon: CalendarCheck },
  { title: 'Collect or get it delivered', text: 'Track your order from confirmed to delivered, then pick up at a hub or have it brought home.', icon: Truck },
]

export default function Landing() {
  const { user } = useAuth()
  const featured = useAsync(() => api.listHarvests(), [])
  return (
    <div className="min-h-screen bg-cream-100">
      <DemoBanner />
      <section className="bg-forest-900 text-white md:rounded-b-[3rem]">
        <div className="mx-auto max-w-6xl px-5 pb-10 pt-5 md:px-8 md:pb-20 md:pt-8">
          <div className="flex items-center justify-between">
            <Logo light />
            {user ? (
              <Link to={homeFor(user.role)} className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20">My dashboard</Link>
            ) : (
              <Link to="/login" className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20">Sign in</Link>
            )}
          </div>

          <div className="mt-6 grid items-center gap-8 md:mt-14 md:grid-cols-2 md:gap-14">
            <div className="order-2 md:order-1">
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-gold-500">Your food. Planned before harvest.</p>
              <h1 className="mt-3 font-display text-4xl font-bold leading-[1.1] md:text-6xl">Fresh food. Straight from the farm.</h1>
              <p className="mt-5 max-w-lg text-base text-white/80 md:text-lg">
                Bulk harvests from Nigerian farms, reserved by households before harvest day and delivered to your door. Farmers see real demand early.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/market" className="inline-flex h-13 items-center justify-center gap-2 rounded-full bg-gold-500 px-8 font-semibold text-forest-950 hover:bg-gold-600">
                  Shop harvests <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/register?role=farmer" className="inline-flex h-13 items-center justify-center rounded-full bg-forest-800 px-8 font-semibold text-white ring-1 ring-white/10 hover:bg-forest-700">
                  I'm a farmer
                </Link>
              </div>
            </div>
            <div className="order-1 md:order-2">
              <img src="/images/hero-basket.jpg" alt="A basket of fresh tomatoes and green peppers" className="h-56 w-full rounded-3xl object-cover md:h-[26rem]" />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-16">
        <h2 className="font-display text-2xl font-bold text-forest-900 md:text-3xl">How it works</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-4 rounded-3xl bg-white p-5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest-700 font-bold text-white">{i + 1}</span>
              <div>
                <p className="font-semibold text-ink-900">{s.title}</p>
                <p className="mt-1 text-sm text-ink-600">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-12 md:px-8 md:pb-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-forest-900 md:text-3xl">On the farm right now</h2>
            <p className="mt-1 text-sm text-ink-600">Upcoming and freshly harvested produce from verified farms.</p>
          </div>
          <Link to="/market" className="shrink-0 text-sm font-semibold text-forest-700">See all</Link>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {featured.loading ? <div className="md:col-span-3"><SkeletonList rows={3} /></div>
            : featured.error ? <p className="text-sm text-ink-600 md:col-span-3">Harvests are unavailable right now. <Link to="/market" className="font-semibold text-forest-700">Open the market</Link></p>
            : featured.data.slice(0, 3).map((h) => <HarvestCard key={h.id} harvest={h} />)}
        </div>
        <DemoTag className="mt-3">Fictional farms and prices</DemoTag>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-5 pb-16 md:grid-cols-2 md:px-8">
        <div className="rounded-3xl bg-white p-6 md:p-8">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gold-100"><PiggyBank className="h-5 w-5 text-[#8A6516]" /></span>
          <h3 className="mt-4 font-display text-xl font-bold text-forest-900">For households</h3>
          <p className="mt-2 text-ink-600">Plan next month's foodstuff before harvest, reserve in bulk and track every order. The Food Budget Planner shows how close you are to your food budget.</p>
          <Link to="/register" className="mt-5 inline-flex items-center gap-2 font-semibold text-forest-700">Create a household account <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="rounded-3xl bg-forest-800 p-6 text-white md:p-8">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10"><Users className="h-5 w-5 text-gold-500" /></span>
          <h3 className="mt-4 font-display text-xl font-bold">For farmers</h3>
          <p className="mt-2 text-white/80">List produce before it's harvested, see how much households have reserved, confirm orders and update progress from the field.</p>
          <Link to="/register?role=farmer" className="mt-5 inline-flex items-center gap-2 font-semibold text-gold-500">List your harvest <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      <footer className="border-t border-cream-200">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-sm text-ink-600 md:flex-row md:items-center md:justify-between md:px-8">
          <Logo />
          <p className="flex items-center gap-2"><ClipboardCheck className="h-4 w-4" />Hackathon prototype. All farms, people, prices and orders shown are fictional demo data.</p>
        </div>
      </footer>
    </div>
  )
}
