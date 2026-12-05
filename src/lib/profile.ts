import type { CoverColor, Saint, Stage } from '../types'
import { LITURGICAL } from './liturgical'
import { daysBetween, today } from './plan'
import { asRecord, createPersistentStore, useStore } from './store'

export const STAGES: { id: Stage; label: string; text: string }[] = [
  { id: 'inquirer', label: 'Inquirer', text: 'Learning about the Orthodox faith' },
  { id: 'catechumen', label: 'Catechumen', text: 'Preparing for Holy Baptism or Chrismation' },
  { id: 'orthodox', label: 'Orthodox Christian', text: 'Growing in the faith' },
]

export const GOALS = [30, 60, 90, 120, 180] as const

/** The reader's own details. Kept only in this browser; never sent anywhere. */
export interface Profile {
  name: string
  /** Patron saint, e.g. "St. Nicholas" */
  patron: string
  stage: Stage | null
  parish: string
  /** Their catechist or priest */
  catechist: string
  /** Minutes of reading a week to aim for */
  goalMinutes: number
  /** Liturgical colour for their profile card and avatar */
  color: CoverColor
  /** The saint in saints.json that `patron` names, if any: gives the name day. */
  patronId: string | null
  /** When they last downloaded a backup (ISO timestamp) */
  lastBackup: string | null
}

export const COLORS = Object.keys(LITURGICAL) as CoverColor[]

export const PROFILE_KEY = 'early-fathers:profile:v1'

const text = (v: unknown) => (typeof v === 'string' ? v.slice(0, 120) : '')

export function normalizeProfile(raw: unknown): Profile {
  const r = asRecord(raw)
  return {
    name: text(r.name),
    patron: text(r.patron),
    stage: STAGES.some((s) => s.id === r.stage) ? (r.stage as Stage) : null,
    parish: text(r.parish),
    catechist: text(r.catechist),
    goalMinutes: GOALS.includes(r.goalMinutes as (typeof GOALS)[number]) ? (r.goalMinutes as number) : 60,
    color: COLORS.includes(r.color as CoverColor) ? (r.color as CoverColor) : 'wine',
    patronId: typeof r.patronId === 'string' && r.patronId ? r.patronId.slice(0, 60) : null,
    lastBackup: typeof r.lastBackup === 'string' && !Number.isNaN(Date.parse(r.lastBackup)) ? r.lastBackup : null,
  }
}

const store = createPersistentStore<Profile>(PROFILE_KEY, () => normalizeProfile({}), normalizeProfile)

export const useProfile = () => useStore(store)
export const updateProfile = (patch: Partial<Profile>) => store.set((p) => ({ ...p, ...patch }))

/** "Matthew · St. John's Parish · catechist Fr. Peter", for handouts and exported notes. */
export function profileLine(p: Profile): string {
  return [p.name.trim(), p.parish.trim(), p.catechist.trim() && `catechist ${p.catechist.trim()}`]
    .filter(Boolean)
    .join(' · ')
}

/** The reader's initial for their avatar, or '' before they give a name. */
export const initial = (p: Profile) => p.name.trim()[0]?.toUpperCase() ?? ''

/** The saint whose name is exactly `text` (ignoring case and spacing), if any. */
export function matchSaint(saints: Saint[], text: string): Saint | undefined {
  const t = text.trim().toLowerCase()
  return t ? saints.find((s) => s.name.toLowerCase() === t) : undefined
}

/**
 * The next celebration of a fixed feast ("MM-DD") on or after `on`, and how many days away it is.
 * A February 29 feast is kept on February 28 in common years.
 */
export function nextNameDay(feast: string, on = today()): { date: string; days: number } {
  const year = Number(on.slice(0, 4))
  const dateIn = (y: number) => {
    const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
    return `${y}-${feast === '02-29' && !leap ? '02-28' : feast}`
  }
  let date = dateIn(year)
  if (daysBetween(on, date) < 0) date = dateIn(year + 1)
  return { date, days: daysBetween(on, date) }
}

/** "today", "tomorrow", "in 12 days" */
export const whenIn = (days: number) => (days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`)

export const BACKUP_DAYS = 30

/** True when the reader has never backed up, or not for over a month. */
export function backupDue(p: Profile, on = today()): boolean {
  return !p.lastBackup || daysBetween(today(new Date(p.lastBackup)), on) > BACKUP_DAYS
}

/** Note that a backup is being made now; call before creating it so the file includes the date. */
export const markBackedUp = () => updateProfile({ lastBackup: new Date().toISOString() })
