import {
  Activity,
  Boxes,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Warehouse,
  X,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import type { UserRole } from '../types/api'

interface NavigationItem {
  label: string
  to: string
  icon: typeof LayoutDashboard
  roles: UserRole[]
}

const navigation: NavigationItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'AUDITOR'] },
  { label: 'Warehouse', to: '/warehouse', icon: Warehouse, roles: ['ADMIN', 'AUDITOR', 'TECHNICIAN'] },
  { label: 'Shuttle', to: '/shuttle', icon: Activity, roles: ['ADMIN', 'AUDITOR', 'TECHNICIAN'] },
  { label: 'User management', to: '/users', icon: Users, roles: ['ADMIN'] },
]

const pageTitles: Record<string, string> = {
  '/dashboard': 'Operations overview',
  '/warehouse': 'Warehouse map',
  '/shuttle': 'Shuttle status',
  '/users': 'User management',
}

function NavigationLinks({ onNavigate }: { onNavigate: () => void }) {
  const { user } = useAuth()
  return (
    <nav aria-label="Primary navigation" className="space-y-1">
      {navigation
        .filter((item) => user && item.roles.includes(user.role))
        .map(({ label, to, icon: Icon }) => (
          <NavLink
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-400/15'
                  : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-100'
              }`
            }
            key={to}
            onClick={onNavigate}
            to={to}
          >
            <Icon aria-hidden="true" size={18} />
            {label}
          </NavLink>
        ))}
    </nav>
  )
}

export function AppShell() {
  const { user, logout } = useAuth()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const title = pageTitles[location.pathname] || 'Operations'
  const initials = user?.username.slice(0, 2).toUpperCase() || 'WM'

  function signOut() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {mobileNavOpen && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-30 bg-slate-950/70 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          type="button"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-800 bg-[#0b1220] px-4 py-5 transition-transform lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-2">
          <NavLink
            aria-label="AeonScan home"
            className="flex items-center gap-3"
            onClick={() => setMobileNavOpen(false)}
            to="/"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-950/30">
              <Boxes aria-hidden="true" size={22} />
            </span>
            <span>
              <span className="block text-sm font-bold tracking-wide text-white">AEONSCAN</span>
              <span className="mt-0.5 block text-[10px] font-semibold tracking-[0.2em] text-slate-500">
                WAREHOUSE OPS
              </span>
            </span>
          </NavLink>
          <button
            aria-label="Close navigation"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 lg:hidden"
            onClick={() => setMobileNavOpen(false)}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>

        <div className="mt-10 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-600">
          Workspace
        </div>
        <div className="mt-3">
          <NavigationLinks onNavigate={() => setMobileNavOpen(false)} />
        </div>

        <div className="mt-auto rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-emerald-300 ring-1 ring-slate-700">
              {initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-slate-100">
                {user?.username}
              </span>
              <span className="mt-0.5 block text-xs capitalize text-slate-500">
                {user?.role.toLowerCase()}
              </span>
            </span>
            <ChevronDown aria-hidden="true" className="text-slate-600" size={16} />
          </div>
          <button
            className="mt-4 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs font-medium text-slate-400 transition hover:bg-slate-800 hover:text-white"
            onClick={signOut}
            type="button"
          >
            <LogOut aria-hidden="true" size={15} />
            Sign out
          </button>
        </div>
        <p className="mt-4 px-2 text-[10px] text-slate-600">AeonScan WMS · Operations console</p>
      </aside>

      <div className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-800/90 bg-slate-950/90 px-4 backdrop-blur-xl sm:px-7 lg:px-10">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open navigation"
              className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
              onClick={() => setMobileNavOpen(true)}
              type="button"
            >
              <Menu aria-hidden="true" size={20} />
            </button>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-slate-500">
                AEONSCAN / OPERATIONS
              </p>
              <h1 className="mt-0.5 text-sm font-semibold text-slate-100">{title}</h1>
            </div>
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-xs text-slate-400 sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
            Operations online
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-7 sm:py-8 lg:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
