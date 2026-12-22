import { type FormEvent, useEffect, useState } from 'react'
import { acceptInvite, adoptGuestWork, ApiError, go, guestWork, readInvite, signIn, signOut, useAccount } from '../store'

const TEXT = { saved: 'All your work is saved in your account.', saving: 'Saving your work…', offline: 'There is no connection. Your work is safe in this browser, and it goes to your account later.', 'signed-out': 'Your session ended. Your work is safe in this browser. Sign in again to save it in your account.' } as const
const words = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong. Try again.')

const useAction = () => {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (e) {
      setError(words(e))
    } finally {
      setBusy(false)
    }
  }
  return { error, busy, run }
}

const Password = ({ fresh, value, onChange }: { fresh?: boolean; value: string; onChange: (v: string) => void }) => {
  const [show, setShow] = useState(false)
  return (
    <div className="field-row">
      <label htmlFor="password">Password</label>
      <input id="password" name="password" type={show ? 'text' : 'password'} autoComplete={fresh ? 'new-password' : 'current-password'} required minLength={fresh ? 10 : undefined} value={value} onChange={(e) => onChange(e.target.value)} />
      <label className="option inline"><input type="checkbox" checked={show} onChange={() => setShow(!show)} /><span>Show the password</span></label>
    </div>
  )
}

const SignIn = ({ known = '' }: { known?: string }) => {
  const [name, setName] = useState(known), [password, setPassword] = useState('')
  const { error, busy, run } = useAction()
  const submit = (e: FormEvent) => { e.preventDefault(); void run(() => signIn(name.trim(), password)) }
  return (
    <form className="account" onSubmit={submit}>
      <div className="field-row"><label htmlFor="username">Username</label><input id="username" name="username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} required readOnly={!!known} value={name} onChange={(e) => setName(e.target.value)} /></div>
      <Password value={password} onChange={setPassword} />
      <p role="alert" className="notice">{error}</p>
      <div className="actions"><button className="primary" disabled={busy}>{busy ? 'One moment…' : 'Sign in'}</button></div>
    </form>
  )
}

export const AccountPage = () => {
  const account = useAccount()
  const { error, busy, run } = useAction()
  const guest = guestWork()
  if (!account)
    return (
      <div className="page">
        <h1>Sign in</h1>
        <p className="lead">With an account, you can continue on any computer or phone.</p>
        <SignIn />
        <p className="meta">You can also learn without an account. Then your progress stays only in this browser. The owner of this site creates accounts.</p>
      </div>
    )
  return (
    <div className="page">
      <h1>{account.username}</h1>
      <p className="lead" role="status">{TEXT[account.sync]}</p>
      {account.sync === 'signed-out' && <SignIn key="again" known={account.username} />}
      {guest > 0 && (
        <section className="lesson-card">
          <h2>This browser has earlier work</h2>
          <p>Somebody solved {guest} {guest === 1 ? 'problem' : 'problems'} here without an account. Add this work only if it is yours.</p>
          <div className="actions"><button className="primary" onClick={adoptGuestWork}>Add it to my account</button></div>
        </section>
      )}
      <p role="alert" className="notice">{error}</p>
      <div className="actions">
        <a className="button primary" href="#/">Go to today</a>
        <button disabled={busy} onClick={() => void run(signOut)}>Sign out</button>
      </div>
      <p className="meta">When you sign out, your progress leaves this browser and stays in your account.</p>
    </div>
  )
}

export const WelcomePage = ({ token }: { token: string }) => {
  const [name, setName] = useState<string | null>(null)
  const [invalid, setInvalid] = useState('')
  const [password, setPassword] = useState('')
  const { error, busy, run } = useAction()
  useEffect(() => { readInvite(token).then(setName, (e: unknown) => setInvalid(words(e))) }, [token])
  if (invalid) return <div className="page"><h1>This link does not work</h1><p className="lead">{invalid}</p><div className="actions"><a className="button primary" href="#/account">Sign in</a></div></div>
  if (!name) return <div className="page"><h1>Welcome</h1><p className="lead">One moment…</p></div>
  return (
    <div className="page">
      <h1>Welcome, {name}</h1>
      <p className="lead">Choose a password. After that, your progress follows you to any computer or phone.</p>
      <form className="account" onSubmit={(e) => { e.preventDefault(); void run(async () => { await acceptInvite(token, password); go(guestWork() ? 'account' : '') }) }}>
        <div className="field-row"><label htmlFor="username">Your username</label><input id="username" name="username" type="text" autoComplete="username" readOnly value={name} /></div>
        <Password fresh value={password} onChange={setPassword} />
        <p className="meta">Use at least 10 characters. Three or four words that do not belong together are easy to remember.</p>
        <p role="alert" className="notice">{error}</p>
        <div className="actions"><button className="primary" disabled={busy}>{busy ? 'One moment…' : 'Save and begin'}</button></div>
      </form>
    </div>
  )
}
