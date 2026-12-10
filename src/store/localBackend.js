const KEY = 'punch.days.v1'

export function readLocalDays() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {}
  } catch {
    return {}
  }
}

export function clearLocalDays() {
  localStorage.removeItem(KEY)
}

/** Device-only storage. Syncs live across tabs via the `storage` event. */
export function createLocalBackend() {
  const listeners = new Set()
  const emit = () => {
    const d = readLocalDays()
    listeners.forEach((l) => l(d, { pending: false, fromCache: false }))
  }
  const write = (d) => {
    localStorage.setItem(KEY, JSON.stringify(d))
    emit()
  }
  const onStorage = (e) => e.key === KEY && emit()

  return {
    mode: 'local',
    subscribe(cb) {
      listeners.add(cb)
      if (listeners.size === 1) window.addEventListener('storage', onStorage)
      cb(readLocalDays(), { pending: false, fromCache: false })
      return () => {
        listeners.delete(cb)
        if (!listeners.size) window.removeEventListener('storage', onStorage)
      }
    },
    async saveDay(day) {
      const d = readLocalDays()
      d[day.date] = day
      write(d)
    },
    async deleteDay(date) {
      const d = readLocalDays()
      delete d[date]
      write(d)
    },
  }
}
