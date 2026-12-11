import { useEffect, useState } from 'react'

const PF_RATE = 0.12
const DEFAULT_DEDUCTION = 167
const LS_GROSS = 'salary.gross'
const LS_DEDUCT = 'salary.deduction'
const DEFAULT_DAYS = 26
const DEFAULT_HPD = 10
const LS_DAYS = 'salary.days'
const LS_HPD = 'salary.hoursPerDay'
const LS_WORKED = 'salary.workedHours'

const inr = (n, digits = 0) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits })

/** Gross → PF wage (gross − deduction) → PF 12% (rounded) → Net (gross − PF). */
export function calcSalary(gross, deduction) {
  const g = Number(gross) || 0
  const d = Number(deduction) || 0
  const pfWage = Math.max(0, g - d)
  const pfExact = pfWage * PF_RATE
  const pf = Math.round(pfExact)
  const net = g - pf
  return { gross: g, deduction: d, pfWage, pfExact, pf, net }
}

/** Gross ÷ days ÷ hours/day = per-hour rate; × worked hours = earned (rounded). */
export function calcHourly(gross, days, hpd, worked) {
  const g = Number(gross) || 0
  const d = Number(days) || 0
  const h = Number(hpd) || 0
  const w = Number(worked) || 0
  const perDay = d > 0 ? g / d : 0
  const perHour = h > 0 ? perDay / h : 0
  const earnedExact = perHour * w
  return { gross: g, days: d, hpd: h, worked: w, perDay, perHour, earnedExact, earned: Math.round(earnedExact) }
}

export default function Salary() {
  const [gross, setGross] = useState(() => localStorage.getItem(LS_GROSS) ?? '')
  const [deduction, setDeduction] = useState(() => localStorage.getItem(LS_DEDUCT) ?? String(DEFAULT_DEDUCTION))

  useEffect(() => localStorage.setItem(LS_GROSS, gross), [gross])
  const [days, setDays] = useState(() => localStorage.getItem(LS_DAYS) ?? String(DEFAULT_DAYS))
  const [hoursPerDay, setHoursPerDay] = useState(() => localStorage.getItem(LS_HPD) ?? String(DEFAULT_HPD))
  const [worked, setWorked] = useState(() => localStorage.getItem(LS_WORKED) ?? '')

  useEffect(() => localStorage.setItem(LS_DEDUCT, deduction), [deduction])
  useEffect(() => localStorage.setItem(LS_DAYS, days), [days])
  useEffect(() => localStorage.setItem(LS_HPD, hoursPerDay), [hoursPerDay])
  useEffect(() => localStorage.setItem(LS_WORKED, worked), [worked])

  const r = calcSalary(gross, deduction)
  const has = r.gross > 0
  const h = calcHourly(gross, days, hoursPerDay, worked)
  const hp = calcSalary(h.earned, deduction)

  return (
    <div className="space-y-4">
      <section className="card p-4 sm:p-5">
        <h2 className="mb-4 text-lg font-semibold tracking-tight">Salary Calculator</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="gross">Gross Salary (₹)</label>
            <input id="gross" className="field text-base! tabular-nums" type="number" inputMode="decimal" min="0"
              placeholder="e.g. 12000" value={gross} onChange={(e) => setGross(e.target.value)} autoFocus />
          </div>
          <div>
            <label className="label" htmlFor="deduct">Minus Amount (₹)</label>
            <div className="flex gap-2">
              <input id="deduct" className="field text-base! tabular-nums" type="number" inputMode="decimal"
                value={deduction} onChange={(e) => setDeduction(e.target.value)} />
              {Number(deduction) !== DEFAULT_DEDUCTION && (
                <button type="button" className="btn-ghost shrink-0 px-3 text-xs" onClick={() => setDeduction(String(DEFAULT_DEDUCTION))}>
                  Reset {DEFAULT_DEDUCTION}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="card divide-y divide-white/5">
        <Row step="1" title="PF Wage" formula={`${inr(r.gross)} − ${inr(r.deduction)}`} value={inr(r.pfWage)} />
        <Row step="2" title="PF (12%)"
          formula={`${inr(r.pfWage)} × 12% = ${inr(r.pfExact, 2)} → rounded`}
          value={inr(r.pf)} tone="text-rose-300" />
        <Row step="3" title="Net (In-hand)" formula={`${inr(r.gross)} − ${inr(r.pf)}`} value={inr(r.net)} tone="text-emerald-300" big />
      </section>

      {has && (
        <section className="grid grid-cols-3 gap-2 text-center">
          <Stat label="Gross" value={inr(r.gross)} />
          <Stat label="PF cut" value={'− ' + inr(r.pf)} tone="text-rose-300" />
          <Stat label="Net" value={inr(r.net)} tone="text-emerald-300" />
        </section>
      )}

      <section className="card p-4 sm:p-5">
        <h2 className="mb-4 text-lg font-semibold tracking-tight">Hourly Salary</h2>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="label" htmlFor="days">Work Days</label>
            <input id="days" className="field text-base! tabular-nums" type="number" inputMode="decimal" min="0"
              value={days} onChange={(e) => setDays(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="hpd">Hours / Day</label>
            <input id="hpd" className="field text-base! tabular-nums" type="number" inputMode="decimal" min="0"
              value={hoursPerDay} onChange={(e) => setHoursPerDay(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="worked">Worked Hours</label>
            <input id="worked" className="field text-base! tabular-nums" type="number" inputMode="decimal" min="0"
              placeholder="e.g. 286" value={worked} onChange={(e) => setWorked(e.target.value)} />
          </div>
        </div>
        {(Number(days) !== DEFAULT_DAYS || Number(hoursPerDay) !== DEFAULT_HPD) && (
          <button type="button" className="btn-ghost mt-3 px-3 text-xs"
            onClick={() => { setDays(String(DEFAULT_DAYS)); setHoursPerDay(String(DEFAULT_HPD)) }}>
            Reset {DEFAULT_DAYS} days / {DEFAULT_HPD} hr
          </button>
        )}
      </section>

      <section className="card divide-y divide-white/5">
        <Row step="1" title="Per Day" formula={`${inr(h.gross)} ÷ ${h.days} days`} value={inr(h.perDay, 2)} />
        <Row step="2" title="Per Hour" formula={`${inr(h.perDay, 2)} ÷ ${h.hpd} hr`} value={inr(h.perHour, 2)} tone="text-sky-300" />
        <Row step="3" title="Hours Salary"
          formula={`${inr(h.perHour, 2)} × ${h.worked} hr = ${inr(h.earnedExact, 2)} → rounded`}
          value={inr(h.earned)} />
        <Row step="4" title="PF Wage" formula={`${inr(h.earned)} − ${inr(hp.deduction)}`} value={inr(hp.pfWage)} />
        <Row step="5" title="PF (12%)"
          formula={`${inr(hp.pfWage)} × 12% = ${inr(hp.pfExact, 2)} → rounded`}
          value={inr(hp.pf)} tone="text-rose-300" />
        <Row step="6" title="Net (In-hand)" formula={`${inr(h.earned)} − ${inr(hp.pf)}`} value={inr(hp.net)} tone="text-emerald-300" big />
      </section>

      {h.earned > 0 && (
        <section className="grid grid-cols-3 gap-2 text-center">
          <Stat label="Hours Salary" value={inr(h.earned)} />
          <Stat label="PF cut" value={'− ' + inr(hp.pf)} tone="text-rose-300" />
          <Stat label="Net" value={inr(hp.net)} tone="text-emerald-300" />
        </section>
      )}
    </div>
  )
}

function Row({ step, title, formula, value, tone = 'text-zinc-100', big }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 sm:px-5">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white/5 text-xs font-semibold text-zinc-400">{step}</span>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium">{title}</div>
        <div className="truncate text-xs text-zinc-500 tabular-nums">{formula}</div>
      </div>
      <div className={`font-semibold tabular-nums ${big ? 'text-2xl' : 'text-lg'} ${tone}`}>{value}</div>
    </div>
  )
}

function Stat({ label, value, tone = 'text-zinc-100' }) {
  return (
    <div className="card px-2 py-3">
      <div className="text-[11px] uppercase tracking-wider text-zinc-500">{label}</div>
      <div className={`mt-1 font-semibold tabular-nums ${tone}`}>{value}</div>
    </div>
  )
}
