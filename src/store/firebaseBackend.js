import { initializeApp } from 'firebase/app'
import {
  getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signOut as fbSignOut,
} from 'firebase/auth'
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  collection, doc, onSnapshot, setDoc, deleteDoc,
} from 'firebase/firestore'
import { firebaseConfig } from './firebaseConfig'

const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
// Offline cache: punches work without network and sync when back online.
const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
})

export const onAuth = (cb) => onAuthStateChanged(auth, cb)

export async function signIn() {
  const provider = new GoogleAuthProvider()
  try {
    await signInWithPopup(auth, provider)
  } catch (e) {
    if (['auth/popup-blocked', 'auth/operation-not-supported-in-environment', 'auth/cancelled-popup-request'].includes(e.code)) {
      await signInWithRedirect(auth, provider)
    } else {
      throw e
    }
  }
}

export const signOut = () => fbSignOut(auth)

export function createCloudBackend(uid) {
  const col = collection(db, 'users', uid, 'days')
  return {
    mode: 'cloud',
    subscribe(cb, onErr) {
      return onSnapshot(
        col,
        { includeMetadataChanges: true },
        (snap) => {
          const out = {}
          snap.forEach((d) => { out[d.id] = d.data() })
          cb(out, { pending: snap.metadata.hasPendingWrites, fromCache: snap.metadata.fromCache })
        },
        onErr,
      )
    },
    saveDay: (day) => setDoc(doc(col, day.date), day),
    deleteDay: (date) => deleteDoc(doc(col, date)),
  }
}
