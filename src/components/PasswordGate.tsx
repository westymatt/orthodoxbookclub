import { useState, type FormEvent, type ReactNode } from 'react'
import { OrthodoxCross } from './OrthodoxCross'

/*
 * A simple shared-password gate. It only hides the UI from casual visitors:
 * the static files (data/*.json, pdfs/*) are still reachable by direct URL.
 *
 * The build embeds only the SHA-256 hash of the password (VITE_SITE_PASSWORD_HASH,
 * set from a GitHub Actions secret). With no hash set, as in local dev, the gate is off.
 * The unlocked state stores the hash, so changing the password locks everyone out again.
 */

const HASH = (import.meta.env.VITE_SITE_PASSWORD_HASH as string | undefined)?.trim().toLowerCase()
const KEY = 'obc:unlocked'

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
}

function isUnlocked(): boolean {
  try {
    return localStorage.getItem(KEY) === HASH
  } catch {
    return false
  }
}

export function PasswordGate({ children }: { children: ReactNode }) {
  const [unlocked, setUnlocked] = useState(() => !HASH || isUnlocked())
  const [value, setValue] = useState('')
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)

  if (unlocked) return children

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    const ok = (await sha256(value)) === HASH
    setBusy(false)
    if (!ok) {
      setError(true)
      return
    }
    try {
      localStorage.setItem(KEY, HASH!)
    } catch {
      // Private mode etc.: stay unlocked for this visit only.
    }
    setUnlocked(true)
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-6">
      <title>Orthodox Book Club</title>
      <form onSubmit={submit} className="card w-full max-w-sm p-8 text-center">
        <OrthodoxCross className="mx-auto h-12 text-gold" />
        <h1 className="mt-4 font-display text-3xl font-semibold">Orthodox Book Club</h1>
        <p className="mt-2 text-sm text-muted">Enter the password to continue.</p>
        <input
          type="password"
          autoFocus
          autoComplete="current-password"
          aria-label="Password"
          aria-invalid={error}
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setError(false)
          }}
          className="mt-6 w-full rounded-xl border border-line bg-surface px-3 py-2 outline-none placeholder:text-muted/70 focus:border-gold"
        />
        {error && (
          <p role="alert" className="mt-2 text-sm text-wine">
            That password is not right.
          </p>
        )}
        <button type="submit" disabled={busy || !value} className="btn-primary mt-4 w-full">
          Enter
        </button>
      </form>
    </main>
  )
}
