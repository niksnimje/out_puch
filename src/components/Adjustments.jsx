import { useState } from 'react'
import Icon from './Icon'
import { fmtDelta, uid } from '../lib/time'

const QUICK = [-30, -15, -5, 5, 15, 30]

/** Manual +/- minute corrections with optional note. */
export default function Adjustments({ value = [], onChange }) {
  const [min, setMin] = useState('')
  const [note, setNote] = useState('')

  const add = (m, n = '') => {
    const v = Math.round(Number(m))
    if (!v) return
    onChange([...value, { id: uid(), min: v, note: n.trim() }])
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-6 gap-1.5">
        {QUICK.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => add(q, q > 0 ? 'Quick add' : 'Quick minus')}
            className={`rounded-lg py-2 text-xs font-semibold tabular-nums transition active:scale-95 ${q < 0 ? 'bg-rose-500/10 text-rose-300 hover:bg-rose-500/20' : 'bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'}`}
          >
            {q > 0 ? '+' : ''}{q}m
          </button>
        ))}
      </div>

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          add(min, note)
          setMin('')
          setNote('')
        }}
      >
        <input className="field w-24! tabular-nums" type="number" inputMode="numeric" placeholder="±min" value={min} onChange={(e) => setMin(e.target.value)} />
        <input className="field" placeholder="Reason (break, forgot punch…)" value={note} onChange={(e) => setNote(e.target.value)} />
        <button className="btn-ghost shrink-0 px-3" disabled={!Number(min)} aria-label="Add adjustment">
          <Icon name="plus" />
        </button>
      </form>

      {value.length > 0 && (
        <ul className="divide-y divide-white/5 rounded-xl border border-white/5">
          {value.map((a) => (
            <li key={a.id} className="flex items-center gap-3 px-3 py-2 text-sm">
              <span className={`w-16 font-semibold tabular-nums ${a.min < 0 ? 'text-rose-300' : 'text-emerald-300'}`}>{fmtDelta(a.min)}</span>
              <span className="flex-1 truncate text-zinc-400">{a.note || '—'}</span>
              <button type="button" onClick={() => onChange(value.filter((x) => x.id !== a.id))} className="rounded-md p-1 text-zinc-500 hover:bg-white/5 hover:text-rose-300" aria-label="Remove">
                <Icon name="trash" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
