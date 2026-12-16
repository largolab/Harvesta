import { Link } from 'react-router-dom'
import { Logo } from '../components/ui.jsx'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <Logo />
      <h1 className="font-display text-2xl font-bold text-forest-900">This page isn't on the farm</h1>
      <p className="text-ink-600">The link may be old or mistyped.</p>
      <Link to="/" className="rounded-full bg-forest-700 px-5 py-3 font-semibold text-white">Back to home</Link>
    </div>
  )
}
