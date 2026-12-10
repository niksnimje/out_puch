import { useRef } from 'react'
import { useStore } from '../store/StoreContext'
import { daysToCsv, download } from '../lib/csv'
import { dateKey } from '../lib/time'
import Sheet from './Sheet'
import Icon from './Icon'

export default function Settings({ onClose }) {
  const s = useStore()
  const fileRef = useRef(null)
  const leftover = Object.keys(s.localLeftover).length

  const exportJson = () => download(`punch-backup-${dateKey()}.json`, JSON.stringify(s.days, null, 2), 'application/json')
  const exportCsv = () => download(`punch-all-${dateKey()}.csv`, daysToCsv(Object.values(s.days).sort((a, b) => a.date.localeCompare(b.date))))

  const importJson = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const data = JSON.parse(await file.text())
      const map = Array.isArray(data) ? Object.fromEntries(data.map((d) => [d.date, d])) : data
      const overwrite = confirm('Overwrite days that already exist?\nOK = overwrite, Cancel = only add missing days')
      const n = s.importDays(map, { overwrite })
      s.notify(`Imported ${n} day(s)`)
    } catch (err) {
      s.notify(`Import failed: ${err.message}`, 'err')
    }
  }

  const uploadLocal = () => {
    const n = s.importDays(s.localLeftover)
    s.clearLocalDays()
    s.notify(`Moved ${n} day(s) from this device to cloud`)
  }

  return (
    <Sheet title="Settings" onClose={onClose}>
      <div className="space-y-6">
        <section className="space-y-3">
          <div className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-3">
            <Icon name={s.mode === 'cloud' ? 'cloud' : 'device'} className="size-5 text-emerald-300" />
            <div className="min-w-0 flex-1 text-sm">
              {s.mode === 'cloud' ? (
                <>
                  <p className="font-medium">Cloud sync on</p>
                  <p className="truncate text-xs text-zinc-500">{s.user?.email}</p>
                </>
              ) : (
                <>
                  <p className="font-medium">This device only</p>
                  <p className="text-xs text-zinc-500">Add Firebase keys in .env.local to sync with your phone.</p>
                </>
              )}
            </div>
            {s.mode === 'cloud' && (
              <button onClick={s.signOut} className="btn-ghost px-3 py-1.5 text-xs">
                <Icon name="logout" className="size-4" /> Sign out
              </button>
            )}
          </div>
          {leftover > 0 && (
            <button onClick={uploadLocal} className="btn-primary w-full">
              <Icon name="upload" className="size-4" /> Move {leftover} local day(s) to cloud
            </button>
          )}
        </section>

        <section className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Target hours / day</label>
            <input type="number" min="1" max="24" step="0.25" className="field tabular-nums" value={s.settings.targetHours}
              onChange={(e) => s.setSettings({ targetHours: Math.max(0.25, Number(e.target.value) || 9) })} />
          </div>
          <div>
            <label className="label">Mismatch alert (min)</label>
            <input type="number" min="0" max="120" className="field tabular-nums" value={s.settings.mismatchMin}
              onChange={(e) => s.setSettings({ mismatchMin: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
        </section>

        <section className="space-y-2">
          <p className="label">Backup</p>
          <div className="grid grid-cols-3 gap-2">
            <button onClick={exportCsv} className="btn-ghost px-2 text-xs"><Icon name="download" className="size-4" /> CSV</button>
            <button onClick={exportJson} className="btn-ghost px-2 text-xs"><Icon name="download" className="size-4" /> JSON</button>
            <button onClick={() => fileRef.current?.click()} className="btn-ghost px-2 text-xs"><Icon name="upload" className="size-4" /> Import</button>
          </div>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importJson} />
        </section>
      </div>
    </Sheet>
  )
}
