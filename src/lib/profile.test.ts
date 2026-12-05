import { describe, expect, it } from 'vitest'
import { backupDue, matchSaint, nextNameDay, normalizeProfile, profileLine } from './profile'

describe('profile', () => {
  it('fills defaults and rejects bad values', () => {
    expect(normalizeProfile(null)).toEqual({
      name: '',
      patron: '',
      stage: null,
      parish: '',
      catechist: '',
      goalMinutes: 60,
      color: 'wine',
      patronId: null,
      lastBackup: null,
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

  it('rejects a bad colour, patron id or backup date', () => {
    expect(normalizeProfile({ color: 'red', patronId: 7, lastBackup: 'soon' })).toMatchObject({
      color: 'wine',
      patronId: null,
      lastBackup: null,
    })
    const at = '2026-11-03T10:00:00.000Z'
    expect(normalizeProfile({ color: 'green', patronId: 'nicholas', lastBackup: at })).toMatchObject({
      color: 'green',
      patronId: 'nicholas',
      lastBackup: at,
    })
  })

  it('matches a saint by name', () => {
    const saints = [{ id: 'nicholas', name: 'St. Nicholas of Myra', feast: '12-06' }]
    expect(matchSaint(saints, '  st. nicholas of myra ')?.id).toBe('nicholas')
    expect(matchSaint(saints, 'St. Nicholas')).toBeUndefined()
    expect(matchSaint(saints, '')).toBeUndefined()
  })

  it('finds the next name day', () => {
    expect(nextNameDay('12-06', '2026-12-06')).toEqual({ date: '2026-12-06', days: 0 })
    expect(nextNameDay('12-19', '2026-12-05')).toEqual({ date: '2026-12-19', days: 14 })
    expect(nextNameDay('01-18', '2026-12-05')).toEqual({ date: '2027-01-18', days: 44 })
    expect(nextNameDay('02-29', '2027-01-01').date).toBe('2027-02-28')
    expect(nextNameDay('02-29', '2028-01-01').date).toBe('2028-02-29')
  })

  it('asks for a backup when there is none or it is old', () => {
    const p = (lastBackup: string | null) => normalizeProfile({ lastBackup })
    expect(backupDue(p(null), '2026-12-05')).toBe(true)
    expect(backupDue(p('2026-11-20T12:00:00'), '2026-12-05')).toBe(false)
    expect(backupDue(p('2026-10-01T12:00:00'), '2026-12-05')).toBe(true)
  })
})
