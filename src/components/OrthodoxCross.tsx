import { useId } from 'react'

/*
 * The three-bar Orthodox cross, drawn in a 100 × 140 box:
 *   - the short upper bar is the title board (titulus)
 *   - the long bar is where Christ's hands were nailed
 *   - the slanted footrest rises on Christ's right (the viewer's left),
 *     toward the good thief, and falls toward the other.
 *
 * "simple" uses heavy bars that stay legible at icon sizes;
 * "budded" adds trefoil terminals for decorative, larger use.
 */

type Variant = 'simple' | 'budded'

const GEOMETRY = {
  simple: { t: 17, top: 6, bottom: 134, titulusY: 24, mainY: 52, mainHalf: 44, footY: 104 },
  budded: { t: 9, top: 14, bottom: 134, titulusY: 30, mainY: 54, mainHalf: 36, footY: 106 },
} as const

const FOOT_ANGLE = 17
const CX = 50

function CrossShapes({ variant }: { variant: Variant }) {
  const g = GEOMETRY[variant]
  const thin = g.t * 0.85
  // Slightly softened corners: crisp at icon sizes, never pointy.
  const radius = variant === 'simple' ? 3 : 1.5
  const bar = (x: number, y: number, w: number, h: number, extra?: object) => (
    <rect x={x} y={y} width={w} height={h} rx={radius} {...extra} />
  )

  return (
    <>
      {/* upright */}
      {bar(CX - g.t / 2, g.top, g.t, g.bottom - g.top)}
      {/* title board */}
      {bar(CX - 19, g.titulusY - thin / 2, 38, thin)}
      {/* main bar */}
      {bar(CX - g.mainHalf, g.mainY - g.t / 2, g.mainHalf * 2, g.t)}
      {/* footrest: positive rotation lowers the right-hand (viewer's) end */}
      {bar(CX - 24, g.footY - thin / 2, 48, thin, { transform: `rotate(${FOOT_ANGLE} ${CX} ${g.footY})` })}
      {variant === 'budded' && (
        <>
          <Trefoil x={CX} y={g.top} dx={0} dy={-1} />
          <Trefoil x={CX - g.mainHalf} y={g.mainY} dx={-1} dy={0} />
          <Trefoil x={CX + g.mainHalf} y={g.mainY} dx={1} dy={0} />
        </>
      )}
    </>
  )
}

/** Three buds at a bar's end; (dx, dy) points outward. */
function Trefoil({ x, y, dx, dy }: { x: number; y: number; dx: number; dy: number }) {
  const [px, py] = [-dy, dx]
  return (
    <>
      <circle cx={x + dx * 3.5} cy={y + dy * 3.5} r={6} />
      <circle cx={x - dx * 1.5 + px * 5.5} cy={y - dy * 1.5 + py * 5.5} r={4.8} />
      <circle cx={x - dx * 1.5 - px * 5.5} cy={y - dy * 1.5 - py * 5.5} r={4.8} />
    </>
  )
}

export function OrthodoxCross({
  variant = 'simple',
  className = '',
  title,
}: {
  variant?: Variant
  className?: string
  /** Accessible name; omit for purely decorative use. */
  title?: string
}) {
  return (
    <svg
      viewBox="0 0 100 140"
      className={`aspect-[5/7] ${className}`}
      fill="currentColor"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      <CrossShapes variant={variant} />
    </svg>
  )
}

/**
 * A decorative emblem: the budded cross in gold within an arched, icon-like
 * frame, with the inscription IC XC NI KA ("Jesus Christ conquers"), IC XC
 * above the main bar and NI KA below it.
 */
export function CrossEmblem({ className = '' }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  const gold = `gold-${id}`
  const ground = `ground-${id}`
  const glow = `glow-${id}`
  const arch = 'M20 340 V120 A110 110 0 0 1 240 120 V340 Z'
  const innerArch = 'M32 328 V122 A98 98 0 0 1 228 122 V328 Z'

  return (
    <svg viewBox="0 0 260 340" className={className} role="img" aria-labelledby={`${id}-t`}>
      <title id={`${id}-t`}>Orthodox cross inscribed IC XC NI KA</title>
      <defs>
        <linearGradient id={gold} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6e6bd" />
          <stop offset="0.45" stopColor="#d7b46a" />
          <stop offset="1" stopColor="#a47a2c" />
        </linearGradient>
        <linearGradient id={ground} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7c1f2c" />
          <stop offset="1" stopColor="#3a0c13" />
        </linearGradient>
        <radialGradient id={glow} cx="0.5" cy="0.36" r="0.55">
          <stop offset="0" stopColor="#f6e6bd" stopOpacity="0.32" />
          <stop offset="1" stopColor="#f6e6bd" stopOpacity="0" />
        </radialGradient>
      </defs>

      <path d={arch} fill={`url(#${ground})`} />
      <path d={arch} fill={`url(#${glow})`} />
      <path d={arch} fill="none" stroke={`url(#${gold})`} strokeWidth="3" />
      <path d={innerArch} fill="none" stroke="#d7b46a" strokeOpacity="0.45" strokeWidth="1" />
      {/* nimbus around the crossing of the bars */}
      <circle cx="130" cy="164" r="62" fill="none" stroke="#d7b46a" strokeOpacity="0.28" strokeWidth="1" />
      <circle cx="130" cy="164" r="70" fill="none" stroke="#d7b46a" strokeOpacity="0.14" strokeWidth="1" />

      <svg x="50" y="78" width="160" height="224" viewBox="0 0 100 140" fill={`url(#${gold})`}>
        <CrossShapes variant="budded" />
        <g
          fill="#f0d9a0"
          fontFamily="'Cormorant Garamond', Georgia, serif"
          fontWeight="600"
          fontSize="12"
          textAnchor="middle"
          letterSpacing="0.5"
        >
          <text x="27" y="45">IC</text>
          <text x="73" y="45">XC</text>
          <text x="27" y="76">NI</text>
          <text x="73" y="76">KA</text>
        </g>
      </svg>

      {/* Golgotha: three gentle steps beneath the cross */}
      <path d="M98 298 h64 M86 308 h88 M74 318 h112" stroke={`url(#${gold})`} strokeWidth="3" strokeLinecap="round" opacity="0.8" />
    </svg>
  )
}

/**
 * The Orthodox Book Club mark: the three-bar cross rising from an open book,
 * drawn in a 100 × 100 box with heavy shapes that stay legible down to 16px.
 * public/favicon.svg uses the same geometry.
 */
export function BookClubMark({ className = '', title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={`aspect-square ${className}`}
      fill="currentColor"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      <rect x="45.5" y="4" width="9" height="62" rx="1.6" />
      <rect x="37" y="13" width="26" height="7" rx="1.6" />
      <rect x="23" y="27" width="54" height="9" rx="1.6" />
      <rect x="35" y="48" width="30" height="6.5" rx="1.6" transform={`rotate(${FOOT_ANGLE} 50 51)`} />
      {/* the open book: two pages, parted at the spine */}
      <path d="M48.5 92 C39 86.5 22 84.5 6 87 V69 C22 66.5 39 68 48.5 74 Z" />
      <path d="M51.5 92 C61 86.5 78 84.5 94 87 V69 C78 66.5 61 68 51.5 74 Z" />
    </svg>
  )
}
