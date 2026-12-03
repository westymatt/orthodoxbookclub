import { Check, Link2, Share2 } from 'lucide-react'
import { useEffect, useState } from 'react'

/**
 * Share a link: the system share sheet where there is one (phones), otherwise
 * copy it to the clipboard and say so.
 */
export function ShareButton({
  url,
  title,
  text,
  label = 'Share invite',
  copyLabel = 'Copy invite link',
  className = 'btn-ghost py-1.5',
}: {
  url: string
  title: string
  text?: string
  /** Shown where the system share sheet is used (phones) */
  label?: string
  /** Shown where the link is copied instead */
  copyLabel?: string
  className?: string
}) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 2500)
    return () => clearTimeout(t)
  }, [copied])

  const canShare = typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches
  const onClick = async () => {
    if (canShare) {
      try {
        await navigator.share({ url, title, text })
        return
      } catch (e) {
        if ((e as Error).name === 'AbortError') return
      }
    }
    await navigator.clipboard.writeText(url)
    setCopied(true)
  }

  return (
    <button className={className} onClick={() => void onClick()} aria-live="polite">
      {copied ? (
        <>
          <Check className="size-4" /> Link copied
        </>
      ) : canShare ? (
        <>
          <Share2 className="size-4" /> {label}
        </>
      ) : (
        <>
          <Link2 className="size-4" /> {copyLabel}
        </>
      )}
    </button>
  )
}
