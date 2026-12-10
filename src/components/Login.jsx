import { useStore } from '../store/StoreContext'
import Icon from './Icon'

export default function Login() {
  const { signIn } = useStore()
  return (
    <div className="grid min-h-dvh place-items-center bg-zinc-950 p-6">
      <div className="card w-full max-w-sm p-8 text-center">
        <img src="/icon.svg" alt="" className="mx-auto size-16" />
        <h1 className="mt-4 text-2xl font-semibold">Punch Tracker</h1>
        <p className="mt-2 text-sm text-zinc-400">Sign in to sync your punches live between phone and computer.</p>
        <button onClick={signIn} className="btn-primary mt-6 w-full py-3">
          <Icon name="login" className="size-4" /> Continue with Google
        </button>
      </div>
    </div>
  )
}
