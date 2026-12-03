import { describe, expect, it } from 'vitest'
import { normalizeProfile, profileLine } from './profile'

describe('profile', () => {
  it('fills defaults and rejects bad values', () => {
    expect(normalizeProfile(null)).toEqual({
      name: '',
      patron: '',
      stage: null,
      parish: '',
      catechist: '',
      goalMinutes: 60,
    })
    const p = normalizeProfile({ name: 'Anna', stage: 'pope', goalMinutes: 7, parish: 42 })
    expect(p).toMatchObject({ name: 'Anna', stage: null, goalMinutes: 60, parish: '' })
    expect(normalizeProfile({ stage: 'catechumen', goalMinutes: 90 })).toMatchObject({ stage: 'catechumen', goalMinutes: 90 })
  })

  it('writes a line for handouts', () => {
    const p = normalizeProfile({ name: 'Anna', parish: 'St. John', catechist: 'Fr. Peter' })
    expect(profileLine(p)).toBe('Anna · St. John · catechist Fr. Peter')
    expect(profileLine(normalizeProfile({}))).toBe('')
  })
})
