import { describe, expect, it } from 'vitest'
import { normalizePreferences } from './preferences'

describe('preferences', () => {
  it('starts with no chosen view, so phones can default to the Text view', () => {
    expect(normalizePreferences(null)).toMatchObject({
      view: null,
      fitWidth: null,
      surface: 'page',
      lineHeight: 1,
      nightPages: false,
      focus: false,
    })
  })

  it('keeps valid choices', () => {
    expect(
      normalizePreferences({ view: 'pages', surface: 'sepia', lineHeight: 2, fitWidth: false, nightPages: true }),
    ).toMatchObject({ view: 'pages', surface: 'sepia', lineHeight: 2, fitWidth: false, nightPages: true })
  })

  it('rejects bad values', () => {
    expect(
      normalizePreferences({ view: 'scroll', surface: 'neon', lineHeight: 9, fitWidth: 'yes', nightPages: 1, zoom: -1 }),
    ).toMatchObject({ view: null, surface: 'page', lineHeight: 1, fitWidth: null, nightPages: false, zoom: 2 })
  })
})
