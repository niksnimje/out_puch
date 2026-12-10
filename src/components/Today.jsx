import { useMemo } from 'react'
import { useStore } from '../store/StoreContext'
import { useNow } from '../lib/useNow'
import { adjMinutes, compare, makeDay, myTotal, rawMinutes } from '../lib/calc'
import { dateKey, fmtClock, fmtDateLabel, fmtDelta, fmtDur, fmtHHMM12, fmtLongDuration } from '../lib/time'
import Adjustments from './Adjustments'
import Icon from './Icon'

const STALE_MS = 18 * 3600 * 1000 // open punch older than this => probably forgot to punch out

export default function Today({ onEdit }) {
  const { days, saveDay, settings, notify } = useStore()
  const now = useNow(1000)
  const today = dateKey(now)

  const { day, forgotten } = useMemo(() => {
    const open = Object.values(days)
      .filter((d) => d.in && !d.out)
      .sort((a, b) => b.in - a.in)[0]
    if (open && now - open.in < STALE_MS) return { day: open, forgotten: null }
    return { day: days[today] ?? makeDay(today), forgotten: open && open.date !== today ? open : null }
  }, [days, today, now])

  const isIn = !!day.in && !day.out
  const isDone = !!day.in && !!day.out
  const raw = rawMinutes(day, now)
  const adj = adjMinutes(day)
  const total = myTotal(day, now)
  const targetMin = settings.targetHours * 60
  const progress = total != null ? Math.min(1, total / targetMin) : 0
  const leaveAt = day.in ? day.in + (targetMin - adj) * 60000 : null
  const remaining = total != null ? targetMin - total : null
  const cmp = compare(day)

  const punch = () => {
    navigator.vibrate?.(40)
    const t = Date.now()
    if (!day.in) {
      saveDay({ ...day, in: t })
      notify(`Punched IN at ${fmtClock(t, true)}`)
    } else if (!day.out) {
      saveDay({ ...day, out: t })
      notify(`Punched OUT at ${fmtClock(t, true)}`)
    }
  }

  const undoOut = () => {
    saveDay({ ...day, out: null })
    notify('Punch out removed — you are IN again')
  }

  return (
    <div className="space-y-4">
      {forgotten && (
        <button onClick={() => onEdit(forgotten.date)} className="card flex w-full items-center gap-3 border-amber-500/20! bg-amber-500/10! p-4 text-left text-sm text-amber-200">
          <Icon name="alert" className="size-5 shrink-0" />
          <span>
            You didn't punch out on <b>{fmtDateLabel(forgotten.date)}</b>. Tap to set the out time.
          </span>
        </button>
      )}

      {/* Punch card */}
      <section className="card relative overflow-hidden p-5 sm:p-6">
        <div className={`pointer-events-none absolute -right-20 -top-20 size-64 rounded-full blur-3xl transition-colors ${isIn ? 'bg-emerald-500/15' : isDone ? 'bg-sky-500/10' : 'bg-zinc-500/10'}`} />
        <div className="relative flex items-start justify-between">
          <div>
            <p className="text-sm text-zinc-400">{fmtDateLabel(day.date, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <p className="mt-1 text-4xl font-semibold tabular-nums tracking-tight sm:text-5xl">{fmtClock(now, true)}</p>
          </div>
          <StatusPill isIn={isIn} isDone={isDone} />
        </div>

        <div className="relative mt-6 flex flex-col items-center">
          <button
            onClick={punch}
            disabled={isDone}
            className={`group relative grid size-44 place-items-center rounded-full text-lg font-bold tracking-wide transition active:scale-95 disabled:active:scale-100 ${
              isIn
                ? 'bg-rose-500 text-white shadow-[0_0_60px_-10px] shadow-rose-500/60 hover:bg-rose-400'
                : isDone
                  ? 'bg-zinc-800 text-zinc-400'
                  : 'bg-emerald-500 text-zinc-950 shadow-[0_0_60px_-10px] shadow-emerald-500/60 hover:bg-emerald-400'
            }`}
          >
            <ProgressRing progress={progress} active={isIn} />
            <span className="flex flex-col items-center">
              <span>{isIn ? 'PUNCH OUT' : isDone ? 'DONE' : 'PUNCH IN'}</span>
              {isIn && <span className="mt-1 font-mono text-sm font-medium opacity-90">{fmtLongDuration(now - day.in)}</span>}
              {isDone && <span className="mt-1 text-sm font-medium">{fmtDur(total)}</span>}
            </span>
          </button>
          {isDone && (
            <button onClick={undoOut} className="mt-4 inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200">
              <Icon name="undo" className="size-3.5" /> Undo punch out
            </button>
          )}
        </div>

        <div className="relative mt-6 grid grid-cols-2 gap-3">
          <Stat label="In" value={fmtClock(day.in, true)} tone="emerald" />
          <Stat label="Out" value={fmtClock(day.out, true)} tone="rose" />
          <Stat label="Worked" value={fmtDur(raw)} />
          <Stat label="Total (with ±)" value={fmtDur(total)} sub={adj ? `${fmtDelta(adj)} adjusted` : null} />
        </div>

        {day.in && (
          <div className="relative mt-3 flex items-center justify-between rounded-xl bg-white/[0.03] px-4 py-3 text-sm">
            <span className="text-zinc-400">
              {settings.targetHours}h target · leave at <b className="text-zinc-100">{fmtClock(leaveAt)}</b>
            </span>
            <span className={`font-semibold tabular-nums ${remaining > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
              {remaining > 0 ? `${fmtDur(remaining)} left` : `+${fmtDur(-remaining)} extra`}
            </span>
          </div>
        )}

        <button onClick={() => onEdit(day.date)} className="btn-ghost relative mt-3 w-full">
          <Icon name="edit" className="size-4" /> Edit times / company punch
        </button>
      </section>

      {/* Manual adjust */}
      <section className="card p-5">
        <h3 className="mb-1 font-semibold">Manual adjust (±)</h3>
        <p className="mb-4 text-xs text-zinc-500">Add or remove minutes, e.g. lunch break, late lift, forgotten punch.</p>
        <Adjustments value={day.adjustments} onChange={(adjustments) => saveDay({ ...day, adjustments })} />
      </section>

      {/* Company comparison */}
      {(day.companyIn || day.companyOut) && (
        <section className="card p-5">
          <h3 className="mb-3 font-semibold">Company machine vs mine</h3>
          <div className="grid grid-cols-3 gap-3 text-center text-sm">
            <Mini label="Machine IN" value={fmtHHMM12(day.companyIn)} sub={cmp.inGap != null ? `${fmtDelta(cmp.inGap)} after me` : null} />
            <Mini label="Machine OUT" value={fmtHHMM12(day.companyOut)} sub={cmp.outGap != null ? `${fmtDelta(cmp.outGap)} before me` : null} />
            <Mini label="Diff" value={fmtDelta(cmp.totalDiff)} tone={diffTone(cmp.totalDiff, settings.mismatchMin)} />
          </div>
        </section>
      )}
    </div>
  )
}

export function diffTone(diff, threshold) {
  if (diff == null) return ''
  return Math.abs(diff) <= threshold ? 'text-emerald-300' : 'text-amber-300'
}

function StatusPill({ isIn, isDone }) {
  const [txt, cls] = isIn
    ? ['Working', 'bg-emerald-500/15 text-emerald-300']
    : isDone
      ? ['Day done', 'bg-sky-500/15 text-sky-300']
      : ['Not in', 'bg-zinc-500/15 text-zinc-300']
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${cls}`}>
      {isIn && <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />}
      {txt}
    </span>
  )
}

function Stat({ label, value, sub, tone }) {
  const color = tone === 'emerald' ? 'text-emerald-300' : tone === 'rose' ? 'text-rose-300' : 'text-zinc-100'
  return (
    <div className="rounded-xl bg-white/[0.03] px-4 py-3">
      <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">{label}</p>
      <p className={`mt-1 text-lg font-semibold tabular-nums ${color}`}>{value}</p>
      {sub && <p className="text-xs text-zinc-500">{sub}</p>}
    </div>
  )
}

function Mini({ label, value, sub, tone = 'text-zinc-100' }) {
  return (
    <div className="rounded-xl bg-white/[0.03] px-2 py-3">
      <p className="text-[10px] uppercase tracking-wider text-zinc-500">{label}</p>
      <p className={`mt-1 font-semibold tabular-nums ${tone}`}>{value}</p>
      {sub && <p className="mt-0.5 text-[11px] text-zinc-500">{sub}</p>}
    </div>
  )
}

function ProgressRing({ progress, active }) {
  const r = 84
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 176 176" className="absolute inset-0 -rotate-90">
      <circle cx="88" cy="88" r={r} fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="5" />
      <circle
        cx="88" cy="88" r={r} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - progress)}
        className={`transition-[stroke-dashoffset] duration-700 ${active ? 'opacity-90' : 'opacity-50'}`}
      />
    </svg>
  )
}
