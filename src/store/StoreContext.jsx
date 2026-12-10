import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { createLocalBackend, readLocalDays, clearLocalDays } from './localBackend'
import { firebaseEnabled } from './firebaseConfig'
import { cleanDay } from '../lib/calc'

const Ctx = createContext(null)
const SETTINGS_KEY = 'punch.settings.v1'
const DEFAULT_SETTINGS = { targetHours: 9, mismatchMin: 5 }

function readSettings() {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function StoreProvider({ children }) {
  const [backend, setBackend] = useState(null)
  const [cloud, setCloud] = useState(null)
  const [user, setUser] = useState(null)
  const [authReady, setAuthReady] = useState(!firebaseEnabled)
  const [days, setDays] = useState({})
  const [meta, setMeta] = useState({ pending: false, fromCache: false })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [online, setOnline] = useState(navigator.onLine)
  const [settings, setSettingsState] = useState(readSettings)
  const [toast, setToast] = useState(null)

  // Pick backend: Firebase (if configured) else localStorage.
  useEffect(() => {
    if (!firebaseEnabled) {
      setBackend(createLocalBackend())
      return
    }
    let unsub
    let cancelled = false
    import('./firebaseBackend')
      .then((mod) => {
        if (cancelled) return
        setCloud(mod)
        unsub = mod.onAuth((u) => {
          setUser(u)
          setAuthReady(true)
          setBackend(u ? mod.createCloudBackend(u.uid) : null)
        })
      })
      .catch((e) => {
        console.error(e)
        setError('Cloud load failed, using this device only.')
        setAuthReady(true)
        setBackend(createLocalBackend())
      })
    return () => {
      cancelled = true
      unsub?.()
    }
  }, [])

  useEffect(() => {
    if (!backend) {
      setDays({})
      return
    }
    setLoading(true)
    return backend.subscribe(
      (d, m) => {
        setDays(d)
        setMeta(m)
        setLoading(false)
      },
      (err) => {
        console.error(err)
        setError(err.message)
        setLoading(false)
      },
    )
  }, [backend])

  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  const notify = useCallback((msg, tone = 'ok') => {
    const id = Date.now()
    setToast({ id, msg, tone })
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 2600)
  }, [])

  const saveDay = useCallback(
    (day) => {
      if (!backend) return
      const clean = cleanDay(day)
      // Optimistic: both backends emit the change immediately; errors surface via toast.
      Promise.resolve(backend.saveDay(clean)).catch((e) => notify(`Save failed: ${e.message}`, 'err'))
      return clean
    },
    [backend, notify],
  )

  const deleteDay = useCallback(
    (date) => {
      if (!backend) return
      Promise.resolve(backend.deleteDay(date)).catch((e) => notify(`Delete failed: ${e.message}`, 'err'))
    },
    [backend, notify],
  )

  const importDays = useCallback(
    (map, { overwrite = false } = {}) => {
      let n = 0
      for (const day of Object.values(map)) {
        if (!day?.date || !/^\d{4}-\d{2}-\d{2}$/.test(day.date)) continue
        if (!overwrite && days[day.date]) continue
        saveDay(day)
        n++
      }
      return n
    },
    [days, saveDay],
  )

  const setSettings = useCallback((patch) => {
    setSettingsState((s) => {
      const next = { ...s, ...patch }
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  const value = useMemo(
    () => ({
      mode: firebaseEnabled ? 'cloud' : 'local',
      days,
      loading,
      error,
      online,
      pending: meta.pending,
      user,
      authReady,
      needsLogin: firebaseEnabled && authReady && !user,
      signIn: async () => {
        try {
          await cloud?.signIn()
        } catch (e) {
          notify(e.message, 'err')
        }
      },
      signOut: () => cloud?.signOut(),
      saveDay,
      deleteDay,
      importDays,
      localLeftover: firebaseEnabled && user ? readLocalDays() : {},
      clearLocalDays,
      settings,
      setSettings,
      toast,
      notify,
    }),
    [days, loading, error, online, meta.pending, user, authReady, cloud, saveDay, deleteDay, importDays, settings, setSettings, toast, notify],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)
