import { ArrowRight, Boxes, LockKeyhole, Warehouse } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { getApiErrorMessage } from '../api/client'
import { useAuth } from '../auth/useAuth'
import { Button } from '../components/Button'

export function LoginPage() {
  const { login } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(username.trim(), password)
    } catch (loginError) {
      setError(getApiErrorMessage(loginError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-10 text-slate-100">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -left-36 top-0 h-96 w-96 rounded-full bg-emerald-500/10 blur-[120px]" />
        <div className="absolute -right-36 bottom-0 h-96 w-96 rounded-full bg-sky-500/10 blur-[120px]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(148,163,184,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.025)_1px,transparent_1px)] bg-[size:44px_44px]" />
      </div>

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/80 shadow-2xl shadow-black/40 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="hidden flex-col justify-between border-r border-slate-800 bg-[#0b1220] p-10 lg:flex">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-400 text-slate-950">
              <Boxes aria-hidden="true" size={24} />
            </span>
            <div>
              <p className="text-sm font-bold tracking-wider text-white">AEONSCAN</p>
              <p className="mt-0.5 text-[10px] font-semibold tracking-[0.2em] text-slate-500">
                WAREHOUSE OPERATIONS
              </p>
            </div>
          </div>
          <div className="max-w-md">
            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
              <Warehouse aria-hidden="true" size={26} />
            </div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">
              Control with clarity
            </p>
            <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-tight text-white">
              Every pallet.
              <br />
              Every location.
              <br />
              In sync.
            </h1>
            <p className="mt-5 max-w-sm text-sm leading-6 text-slate-400">
              A precise view of warehouse capacity, shuttle readiness, and the movement of goods.
            </p>
          </div>
          <p className="text-xs text-slate-600">AeonScan Warehouse Management System</p>
        </section>

        <section className="flex flex-col justify-center px-6 py-10 sm:px-10 lg:px-12">
          <div className="mb-8 lg:hidden">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400 text-slate-950">
                <Boxes aria-hidden="true" size={21} />
              </span>
              <span className="text-sm font-bold tracking-wider text-white">AEONSCAN WMS</span>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
              Secure operations access
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white">
              Welcome back
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Sign in with your assigned warehouse account.
            </p>
          </div>

          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300" htmlFor="username">
                Username
              </label>
              <input
                autoComplete="username"
                autoFocus
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-400/70 focus:ring-2 focus:ring-emerald-400/10"
                id="username"
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Your username"
                required
                value={username}
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300" htmlFor="password">
                Password
              </label>
              <div className="relative">
                <LockKeyhole
                  aria-hidden="true"
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600"
                  size={17}
                />
                <input
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/70 py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-400/70 focus:ring-2 focus:ring-emerald-400/10"
                  id="password"
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  required
                  type="password"
                  value={password}
                />
              </div>
            </div>
            {error && (
              <p
                className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-200"
                role="alert"
              >
                {error}
              </p>
            )}
            <Button className="w-full justify-between px-5 py-3" disabled={submitting} type="submit">
              <span>{submitting ? 'Signing in…' : 'Sign in to operations'}</span>
              <ArrowRight aria-hidden="true" size={17} />
            </Button>
          </form>

          <div className="mt-8 flex items-center justify-center gap-2 border-t border-slate-800 pt-5 text-xs text-slate-600">
            <LockKeyhole aria-hidden="true" size={13} />
            Protected access · Role-based permissions
          </div>
        </section>
      </div>
    </main>
  )
}
