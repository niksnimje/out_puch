export const pad = (n) => String(n).padStart(2, '0')
const DAY_MS = 86400000

/** Local date key YYYY-MM-DD */
export function dateKey(d = new Date()) {
  const x = d instanceof Date ? d : new Date(d)
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`
}
export const monthKey = (d = new Date()) => dateKey(d).slice(0, 7)

export function parseDateKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** "HH:MM" for an epoch ms */
export function toHHMM(ms) {
  if (ms == null) return ''
  const d = new Date(ms)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** "HH:MM" on `date` -> epoch ms. If result is before `notBefore`, roll to next day (night shift). */
export function fromHHMM(date, hhmm, notBefore) {
  if (!hhmm) return null
  const [h, m] = hhmm.split(':').map(Number)
  const base = parseDateKey(date)
  let t = new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m).getTime()
  if (notBefore != null && t < notBefore) t += DAY_MS
  return t
}

export function hhmmToMin(s) {
  if (!s || !/^\d{1,2}:\d{2}$/.test(s)) return null
  const [h, m] = s.split(':').map(Number)
  return h * 60 + m
}

/** minutes-of-day of an epoch ms (fractional) */
export function msToDayMin(ms) {
  const d = new Date(ms)
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60
}

export function fmtClock(ms, seconds = false) {
  if (ms == null) return '--:--'
  return new Date(ms).toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit', ...(seconds && { second: '2-digit' }), hour12: true,
  })
}

export function fmtHHMM12(s) {
  const m = hhmmToMin(s)
  if (m == null) return '--:--'
  const d = new Date(2000, 0, 1, Math.floor(m / 60), m % 60)
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
}

/** 545 -> "9h 05m" ; -12 -> "-0h 12m" */
export function fmtDur(min) {
  if (min == null || Number.isNaN(min)) return '—'
  const sign = min < 0 ? '-' : ''
  const a = Math.round(Math.abs(min))
  return `${sign}${Math.floor(a / 60)}h ${pad(a % 60)}m`
}
export const fmtSigned = (min) => (min == null ? '—' : (Math.round(min) > 0 ? '+' : '') + fmtDur(min))

/** Short signed minutes: "+5m", "-1h 10m" */
export function fmtDelta(min) {
  if (min == null) return '—'
  const r = Math.round(min)
  if (r === 0) return '0m'
  const a = Math.abs(r)
  const s = r > 0 ? '+' : '-'
  return a < 60 ? `${s}${a}m` : `${s}${Math.floor(a / 60)}h ${pad(a % 60)}m`
}

export function fmtLongDuration(ms) {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
}

export function fmtDateLabel(key, opts = { weekday: 'short', day: '2-digit', month: 'short' }) {
  return parseDateKey(key).toLocaleDateString('en-IN', opts)
}

export function daysInMonth(month /* YYYY-MM */) {
  const [y, m] = month.split('-').map(Number)
  const n = new Date(y, m, 0).getDate()
  return Array.from({ length: n }, (_, i) => `${month}-${pad(i + 1)}`)
}

export function shiftMonth(month, delta) {
  const [y, m] = month.split('-').map(Number)
  return monthKey(new Date(y, m - 1 + delta, 1))
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
