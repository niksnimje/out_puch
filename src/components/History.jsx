import { useMemo, useState } from 'react'
import { useStore } from '../store/StoreContext'
import { useNow } from '../lib/useNow'
import { adjMinutes, compare, myTotal } from '../lib/calc'
import { fmtClock, fmtDateLabel, fmtDelta, fmtDur, monthKey } from '../lib/time'
import MonthPicker from './MonthPicker'
import Icon from './Icon'
import { diffTone } from './Today'

export default function History({ onEdit, onAdd }) {
  const { days, settings } = useStore()
  const now = useNow(30000)
  const [month, setMonth] = useState(monthKey())

  const list = useMemo(
    () => Object.values(days).filter((d) => d.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date)),
    [days, month],
  )

  const stats = useMemo(() => {
    const worked = list.filter((d) => d.in)
    const total = worked.reduce((s, d) => s + (myTotal(d, now) ?? 0), 0)
    const target = worked.length * settings.targetHours * 60
    return { count: worked.length, total, avg: worked.length ? total / worked.length : null, balance: total - target }
  }, [list, now, settings.targetHours])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <MonthPicker value={month} onChange={setMonth} />
        <button onClick={onAdd} className="btn-ghost px-3">
          <Icon name="plus" className="size-4" /> Add day
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Summary label="Days" value={stats.count} />
        <Summary label="Total" value={fmtDur(stats.total)} />
        <Summary label="Avg / day" value={fmtDur(stats.avg)} />
        <Summary label={`vs ${settings.targetHours}h target`} value={fmtDelta(stats.balance)} tone={stats.balance >= 0 ? 'text-emerald-300' : 'text-amber-300'} />
      </div>

      {list.length === 0 ? (
        <div className="card p-10 text-center text-sm text-zinc-500">No entries this month.</div>
      ) : (
        <ul className="space-y-2">
          {list.map((d) => {
            const total = myTotal(d, now)
            const adj = adjMinutes(d)
            const cmp = compare(d)
            const open = d.in && !d.out
            return (
              <li key={d.date}>
                <button onClick={() => onEdit(d.date)} className="card flex w-full items-center gap-4 p-4 text-left transition hover:bg-zinc-800/70">
                  <div className="w-12 shrink-0 text-center">
                    <p className="text-[11px] uppercase text-zinc-500">{fmtDateLabel(d.date, { weekday: 'short' })}</p>
                    <p className="text-xl font-semibold tabular-nums">{d.date.slice(8)}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm tabular-nums">
                      <span className="text-emerald-300">{fmtClock(d.in)}</span>
                      <span className="mx-1.5 text-zinc-600">→</span>
                      <span className={open ? 'text-amber-300' : 'text-rose-300'}>{open ? 'running' : fmtClock(d.out)}</span>
                    </p>
                    <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-zinc-500">
                      {adj !== 0 && <span>{fmtDelta(adj)} adj</span>}
                      {(d.companyIn || d.companyOut) && <span>Co: {d.companyIn || '--'}–{d.companyOut || '--'}</span>}
                      {d.note && <span className="truncate">· {d.note}</span>}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold tabular-nums">{fmtDur(total)}</p>
                    {cmp.totalDiff != null && (
                      <p className={`text-xs tabular-nums ${diffTone(cmp.totalDiff, settings.mismatchMin)}`}>{fmtDelta(cmp.totalDiff)} vs Co</p>
                    )}
                  </div>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export function Summary({ label, value, tone = 'text-zinc-100' }) {
  return (
    <div className="card px-4 py-3">
      <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">{label}</p>
      <p className={`mt-1 text-lg font-semibold tabular-nums ${tone}`}>{value}</p>
    </div>
  )
}
