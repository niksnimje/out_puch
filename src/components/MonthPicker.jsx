import Icon from './Icon'
import { monthKey, shiftMonth } from '../lib/time'

export default function MonthPicker({ value, onChange }) {
  const label = new Date(`${value}-01T00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  const isCurrent = value >= monthKey()
  return (
    <div className="flex items-center gap-1 rounded-xl bg-white/5 p-1">
      <button onClick={() => onChange(shiftMonth(value, -1))} className="rounded-lg p-1.5 hover:bg-white/10" aria-label="Previous month">
        <Icon name="chevL" className="size-4" />
      </button>
      <span className="min-w-32 text-center text-sm font-medium">{label}</span>
      <button onClick={() => onChange(shiftMonth(value, 1))} disabled={isCurrent} className="rounded-lg p-1.5 hover:bg-white/10 disabled:opacity-30" aria-label="Next month">
        <Icon name="chevR" className="size-4" />
      </button>
    </div>
  )
}
