import { useState } from 'react'
import { useStore } from './store/StoreContext'
import Today from './components/Today'
import History from './components/History'
import Compare from './components/Compare'
import Salary from './components/Salary'
import Settings from './components/Settings'
import Login from './components/Login'
import DayEditor from './components/DayEditor'
import Icon from './components/Icon'

const TABS = [
  { id: 'today', label: 'Today', icon: 'clock' },
  { id: 'history', label: 'History', icon: 'list' },
  { id: 'compare', label: 'Compare', icon: 'scale' },
  { id: 'salary', label: 'Salary', icon: 'calc' },
]

export default function App() {
  const { authReady, needsLogin, loading, error, toast } = useStore()
  const [tab, setTab] = useState('today')
  const [editing, setEditing] = useState(undefined) // undefined = closed, null = new day, 'YYYY-MM-DD' = edit
  const [showSettings, setShowSettings] = useState(false)

  if (!authReady || (loading && !needsLogin)) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <div className="size-8 animate-spin rounded-full border-2 border-emerald-400 border-t-transparent" />
      </div>
    )
  }
  if (needsLogin) return <Login />

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-white/5 bg-zinc-950/80 pt-[env(safe-area-inset-top)] backdrop-blur-lg">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <img src="/icon.svg" alt="" className="size-8" />
            <span className="font-semibold tracking-tight">Punch Tracker</span>
          </div>
          <div className="flex items-center gap-2">
            <SyncBadge />
            <button onClick={() => setShowSettings(true)} className="rounded-xl p-2 text-zinc-400 hover:bg-white/5 hover:text-zinc-100" aria-label="Settings">
              <Icon name="gear" />
            </button>
          </div>
        </div>
        {/* Desktop tabs */}
        <nav className="mx-auto hidden max-w-3xl gap-1 px-4 pb-2 sm:flex">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition ${tab === t.id ? 'bg-white/10 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'}`}>
              <Icon name={t.icon} className="size-4" /> {t.label}
            </button>
          ))}
        </nav>
      </header>

      {error && <div className="mx-auto max-w-3xl px-4 pt-3 text-xs text-rose-300">{error}</div>}

      <main className="mx-auto max-w-3xl px-4 pb-32 pt-4 sm:pb-10">
        {tab === 'today' && <Today onEdit={setEditing} />}
        {tab === 'history' && <History onEdit={setEditing} onAdd={() => setEditing(null)} />}
        {tab === 'compare' && <Compare onEdit={setEditing} />}
        {tab === 'salary' && <Salary />}
      </main>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-white/5 bg-zinc-950/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg sm:hidden">
        <div className="grid grid-cols-4">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex flex-col items-center gap-1 py-3 text-[11px] font-medium transition ${tab === t.id ? 'text-emerald-300' : 'text-zinc-500'}`}>
              <Icon name={t.icon} className="size-5" />
              {t.label}
            </button>
          ))}
        </div>
      </nav>

      {editing !== undefined && <DayEditor key={editing ?? 'new'} date={editing} onClose={() => setEditing(undefined)} />}
      {showSettings && <Settings onClose={() => setShowSettings(false)} />}

      {toast && (
        <div key={toast.id} className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4 sm:bottom-8">
          <div className={`rounded-xl px-4 py-2.5 text-sm font-medium shadow-xl ${toast.tone === 'err' ? 'bg-rose-500 text-white' : 'bg-zinc-100 text-zinc-900'}`}>
            {toast.msg}
          </div>
        </div>
      )}
    </div>
  )
}

function SyncBadge() {
  const { mode, online, pending } = useStore()
  const [txt, cls] =
    mode === 'local'
      ? ['Device', 'text-zinc-400 bg-white/5']
      : !online
        ? ['Offline', 'text-amber-300 bg-amber-500/10']
        : pending
          ? ['Syncing', 'text-sky-300 bg-sky-500/10']
          : ['Live', 'text-emerald-300 bg-emerald-500/10']
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${cls}`}>
      <span className={`size-1.5 rounded-full bg-current ${mode === 'cloud' && online && !pending ? 'animate-pulse' : ''}`} />
      {txt}
    </span>
  )
}
