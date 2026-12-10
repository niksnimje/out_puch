import { useState } from 'react'
import { useStore } from '../store/StoreContext'
import { compare, makeDay } from '../lib/calc'
import { dateKey, fmtDateLabel, fmtDelta, fmtDur, fromHHMM, toHHMM } from '../lib/time'
import Adjustments from './Adjustments'
import Sheet from './Sheet'
import Icon from './Icon'
import { diffTone } from './Today'

/** Edit (or create) any day: my in/out, company machine in/out, ± adjustments, note. */
export default function DayEditor({ date, onClose }) {
  const { days, saveDay, deleteDay, notify, settings } = useStore()
  const isNew = !date
  const original = date ? days[date] ?? makeDay(date) : null

  const [form, setForm] = useState(() => ({
    date: date ?? dateKey(),
    in: toHHMM(original?.in),
    out: toHHMM(original?.out),
    companyIn: original?.companyIn ?? '',
    companyOut: original?.companyOut ?? '',
    adjustments: original?.adjustments ?? [],
    note: original?.note ?? '',
  }))
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target ? e.target.value : e }))

  // Keep original seconds if the HH:MM wasn't changed.
  const inMs = original?.in && toHHMM(original.in) === form.in && original.date === form.date ? original.in : fromHHMM(form.date, form.in)
  const outMs = original?.out && toHHMM(original.out) === form.out && original.date === form.date ? original.out : fromHHMM(form.date, form.out, inMs)
  const draft = { ...form, in: inMs, out: outMs }
  const cmp = compare(draft)

  const exists = isNew && days[form.date]
  const save = () => {
    if (form.out && !form.in) return notify('Set an IN time before OUT', 'err')
    saveDay(draft)
    if (!isNew && original.date !== form.date) deleteDay(original.date)
    notify('Saved')
    onClose()
  }
  const remove = () => {
    if (!confirm(`Delete ${fmtDateLabel(date)}?`)) return
    deleteDay(date)
    notify('Deleted')
    onClose()
  }

  return (
    <Sheet
      title={isNew ? 'Add day' : fmtDateLabel(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
      onClose={onClose}
      footer={
        <div className="flex gap-2">
          {!isNew && (
            <button onClick={remove} className="btn-danger px-3" aria-label="Delete day">
              <Icon name="trash" className="size-4" />
            </button>
          )}
          <button onClick={onClose} className="btn-ghost flex-1">Cancel</button>
          <button onClick={save} disabled={!!exists} className="btn-primary flex-1">Save</button>
        </div>
      }
    >
      <div className="space-y-5">
        {isNew && (
          <div>
            <label className="label">Date</label>
            <input type="date" className="field" value={form.date} max={dateKey()} onChange={set('date')} />
            {exists && <p className="mt-1.5 text-xs text-amber-300">This date already exists — open it from History to edit.</p>}
          </div>
        )}

        <fieldset>
          <legend className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <span className="size-2 rounded-full bg-emerald-400" /> My punch (lift)
          </legend>
          <div className="grid grid-cols-2 gap-3">
            <TimeField label="In" value={form.in} onChange={set('in')} />
            <TimeField label="Out" value={form.out} onChange={set('out')} />
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <span className="size-2 rounded-full bg-sky-400" /> Company machine (from report)
          </legend>
          <div className="grid grid-cols-2 gap-3">
            <TimeField label="In" value={form.companyIn} onChange={set('companyIn')} />
            <TimeField label="Out" value={form.companyOut} onChange={set('companyOut')} />
          </div>
        </fieldset>

        <div>
          <label className="label">Manual adjust (±)</label>
          <Adjustments value={form.adjustments} onChange={set('adjustments')} />
        </div>

        <div>
          <label className="label">Note</label>
          <textarea className="field min-h-16 resize-y" placeholder="Anything to remember for this day…" value={form.note} onChange={set('note')} />
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-xl bg-white/[0.03] p-3 text-center text-sm">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Mine</p>
            <p className="font-semibold tabular-nums">{fmtDur(cmp.mine)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Company</p>
            <p className="font-semibold tabular-nums">{fmtDur(cmp.comp)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Diff</p>
            <p className={`font-semibold tabular-nums ${diffTone(cmp.totalDiff, settings.mismatchMin)}`}>{fmtDelta(cmp.totalDiff)}</p>
          </div>
        </div>
      </div>
    </Sheet>
  )
}

function TimeField({ label, value, onChange }) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex gap-1.5">
        <input type="time" className="field tabular-nums" value={value} onChange={onChange} />
        {value && (
          <button type="button" onClick={() => onChange('')} className="rounded-xl px-2 text-zinc-500 hover:bg-white/5 hover:text-zinc-200" aria-label={`Clear ${label}`}>
            <Icon name="x" className="size-4" />
          </button>
        )}
      </div>
    </div>
  )
}
