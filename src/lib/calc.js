import { hhmmToMin, msToDayMin } from './time'

/** Normalised day record (no `undefined`, which Firestore rejects). */
export function makeDay(date, patch = {}) {
  return cleanDay({ date, ...patch })
}
export function cleanDay(d) {
  return {
    date: d.date,
    in: d.in ?? null,
    out: d.out ?? null,
    adjustments: (d.adjustments ?? []).map((a) => ({ id: a.id, min: Number(a.min) || 0, note: a.note ?? '' })),
    companyIn: d.companyIn ?? '',
    companyOut: d.companyOut ?? '',
    note: d.note ?? '',
    updatedAt: Date.now(),
  }
}

export const adjMinutes = (day) => (day?.adjustments ?? []).reduce((s, a) => s + (Number(a.min) || 0), 0)

/** Raw worked minutes from my punches (live if still punched in). */
export function rawMinutes(day, now = Date.now()) {
  if (!day?.in) return null
  return Math.max(0, ((day.out ?? now) - day.in) / 60000)
}

/** My total = punches + manual +/- adjustments. */
export function myTotal(day, now) {
  const raw = rawMinutes(day, now)
  const adj = adjMinutes(day)
  if (raw == null) return adj ? adj : null
  return raw + adj
}

export function companyTotal(day) {
  const a = hhmmToMin(day?.companyIn)
  const b = hhmmToMin(day?.companyOut)
  if (a == null || b == null) return null
  let d = b - a
  if (d < 0) d += 1440
  return d
}

const wrap = (d) => (d > 720 ? d - 1440 : d < -720 ? d + 1440 : d)

/**
 * Comparison between my record and the company report.
 * inGap  = company IN  - my IN   (positive => company recorded later than me)
 * outGap = my OUT - company OUT  (positive => I left the building after the machine punch)
 * totalDiff = my total - company total (positive => company shows LESS than me)
 */
export function compare(day) {
  const ci = hhmmToMin(day?.companyIn)
  const co = hhmmToMin(day?.companyOut)
  const inGap = ci != null && day?.in ? wrap(ci - msToDayMin(day.in)) : null
  const outGap = co != null && day?.out ? wrap(msToDayMin(day.out) - co) : null
  const mine = day?.out ? myTotal(day) : null
  const comp = companyTotal(day)
  const totalDiff = mine != null && comp != null ? mine - comp : null
  return { inGap, outGap, mine, comp, totalDiff }
}

export const hasCompany = (day) => !!(day?.companyIn || day?.companyOut)
