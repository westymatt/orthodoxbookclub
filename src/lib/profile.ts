import type { Stage } from '../types'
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
}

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
