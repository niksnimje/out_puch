import { useMemo, useState } from 'react'
import { useStore } from '../store/StoreContext'
import { compare, makeDay } from '../lib/calc'
import { dateKey, daysInMonth, fmtClock, fmtDateLabel, fmtDelta, fmtDur, monthKey } from '../lib/time'
import { daysToCsv, download } from '../lib/csv'
import MonthPicker from './MonthPicker'
import Icon from './Icon'
import { Summary } from './History'
import { diffTone } from './Today'

/** Month view to type in the company report and spot mismatches. */
export default function Compare({ onEdit }) {
  const { days, saveDay, settings } = useStore()
  const [month, setMonth] = useState(monthKey())
  const [allDays, setAllDays] = useState(false)
  const [onlyIssues, setOnlyIssues] = useState(false)

  const rows = useMemo(() => {
    const today = dateKey()
    const keys = allDays
      ? daysInMonth(month).filter((k) => k <= today)
      : Object.keys(days).filter((k) => k.startsWith(month)).sort()
    return keys
      .map((k) => days[k] ?? makeDay(k))
      .map((d) => ({ d, c: compare(d) }))
      .filter(({ c }) => !onlyIssues || (c.totalDiff != null && Math.abs(c.totalDiff) > settings.mismatchMin))
  }, [days, month, allDays, onlyIssues, settings.mismatchMin])

  const totals = useMemo(() => {
    let mine = 0, comp = 0, issues = 0, matched = 0
    for (const { c } of rows) {
      if (c.mine != null && c.comp != null) {
        mine += c.mine
        comp += c.comp
        matched++
        if (Math.abs(c.totalDiff) > settings.mismatchMin) issues++
      }
    }
    return { mine, comp, diff: mine - comp, issues, matched }
  }, [rows, settings.mismatchMin])

  const setCo = (d, key, value) => {
    if (value && !/^\d{2}:\d{2}$/.test(value)) return
    saveDay({ ...d, [key]: value })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <MonthPicker value={month} onChange={setMonth} />
        <button
          onClick={() => download(`punch-${month}.csv`, daysToCsv(rows.map((r) => r.d)))}
          className="btn-ghost px-3"
          disabled={!rows.length}
        >
          <Icon name="download" className="size-4" /> CSV
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Summary label="Mine (compared)" value={fmtDur(totals.mine)} />
        <Summary label="Company" value={fmtDur(totals.comp)} />
        <Summary label="Difference" value={fmtDelta(totals.matched ? totals.diff : null)} tone={diffTone(totals.matched ? totals.diff : null, settings.mismatchMin * Math.max(1, totals.matched))} />
        <Summary label={`Issues (>${settings.mismatchMin}m)`} value={`${totals.issues} / ${totals.matched}`} tone={totals.issues ? 'text-amber-300' : 'text-emerald-300'} />
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        <Toggle on={allDays} onClick={() => setAllDays((v) => !v)}>Show every day of month</Toggle>
        <Toggle on={onlyIssues} onClick={() => setOnlyIssues((v) => !v)}>Only mismatches</Toggle>
      </div>

      <p className="text-xs text-zinc-500">
        Type the machine IN/OUT from the company report. <b className="text-zinc-300">Diff</b> = my total − company total
        (positive means company shows less than you).
      </p>

      {rows.length === 0 ? (
        <div className="card p-10 text-center text-sm text-zinc-500">Nothing to compare for this month.</div>
      ) : (
        <ul className="space-y-2">
          {rows.map(({ d, c }) => {
            const bad = c.totalDiff != null && Math.abs(c.totalDiff) > settings.mismatchMin
            return (
              <li key={d.date} className={`card p-3 sm:p-4 ${bad ? 'border-amber-500/30!' : ''}`}>
                <div className="flex items-center justify-between gap-2">
                  <button onClick={() => onEdit(d.date)} className="flex items-center gap-2 text-sm font-medium hover:text-emerald-300">
                    {fmtDateLabel(d.date)} <Icon name="edit" className="size-3.5 text-zinc-500" />
                  </button>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${c.totalDiff == null ? 'bg-white/5 text-zinc-500' : bad ? 'bg-amber-500/15 text-amber-300' : 'bg-emerald-500/15 text-emerald-300'}`}>
                    {c.totalDiff == null ? 'pending' : fmtDelta(c.totalDiff)}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-[auto_1fr_1fr_auto] items-center gap-x-3 gap-y-2 text-sm">
                  <span className="text-[11px] uppercase tracking-wider text-zinc-500">Mine</span>
                  <span className="tabular-nums text-emerald-300">{fmtClock(d.in)}</span>
                  <span className="tabular-nums text-rose-300">{fmtClock(d.out)}</span>
                  <span className="text-right font-semibold tabular-nums">{fmtDur(c.mine)}</span>

                  <span className="text-[11px] uppercase tracking-wider text-zinc-500">Co.</span>
                  <input type="time" className="field px-2! py-1.5! tabular-nums" value={d.companyIn} onChange={(e) => setCo(d, 'companyIn', e.target.value)} aria-label="Company in" />
                  <input type="time" className="field px-2! py-1.5! tabular-nums" value={d.companyOut} onChange={(e) => setCo(d, 'companyOut', e.target.value)} aria-label="Company out" />
                  <span className="text-right font-semibold tabular-nums">{fmtDur(c.comp)}</span>
                </div>

                {(c.inGap != null || c.outGap != null) && (
                  <p className="mt-2 text-xs text-zinc-500">
                    {c.inGap != null && <>Machine IN {fmtDelta(c.inGap)} after my IN. </>}
                    {c.outGap != null && <>Machine OUT {fmtDelta(c.outGap)} before my OUT.</>}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function Toggle({ on, onClick, children }) {
  return (
    <button onClick={onClick} className={`rounded-full border px-3 py-1.5 transition ${on ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-white/10 text-zinc-400 hover:text-zinc-200'}`}>
      {children}
    </button>
  )
}
