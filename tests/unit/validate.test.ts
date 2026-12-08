import { describe, expect, it, vi } from 'vitest'
import {
  isoDateTime,
  optionalCoordinate,
  optionalText,
  pickFields,
  requiredBoolean,
  requiredText,
  routeInt,
  routeUuid,
  wholeNumber
} from '../../server/utils/validate'
import { expectBadRequest } from '../helpers'

describe('text and number validation', () => {
  it('trims required text and preserves valid lengths', () => {
    expect(requiredText('  Flood update  ', 'title', 1, 150)).toBe('Flood update')
  })

  it('rejects text outside the allowed length', () => {
    expectBadRequest(
      () => requiredText('', 'title', 1, 150),
      'title must be 1 to 150 characters'
    )
  })

  it('normalizes optional text', () => {
    expect(optionalText(undefined, 'notes', 500)).toBeNull()
    expect(optionalText('  ', 'notes', 500)).toBeNull()
    expect(optionalText(' Open ', 'notes', 500)).toBe('Open')
  })

  it('accepts only integer values in range', () => {
    expect(wholeNumber(10, 'families_evacuated', 0, 1_000_000)).toBe(10)
    expectBadRequest(
      () => wholeNumber(1.5, 'families_evacuated', 0, 1_000_000),
      'families_evacuated must be a whole number from 0 to 1000000'
    )
  })

  it('rounds coordinates to six decimal places', () => {
    expect(optionalCoordinate(14.123456789, 'latitude', -90, 90)).toBe(14.123457)
  })
})

describe('remaining field validation', () => {
  it('requires booleans unless a fallback is provided', () => {
    expect(requiredBoolean(undefined, 'publish', false)).toBe(false)
    expect(requiredBoolean(true, 'publish')).toBe(true)
  })

  it('normalizes valid ISO dates', () => {
    expect(isoDateTime('2026-12-08T10:30:00Z', 'reported_at')).toBe('2026-12-08T10:30:00.000Z')
  })

  it('requires at least one field for partial updates', () => {
    expectBadRequest(
      () => pickFields({}, { title: (value) => requiredText(value, 'title', 1, 150) }, true),
      'Send at least one field to change'
    )
  })

  it('returns only supplied fields for partial updates', () => {
    expect(pickFields(
      { title: ' Updated title ' },
      { title: (value) => requiredText(value, 'title', 1, 150) },
      true
    )).toEqual({ title: 'Updated title' })
  })

  it('validates route integers and UUIDs', () => {
    vi.stubGlobal('getRouterParam', () => '12')
    expect(routeInt({} as never)).toBe(12)

    vi.stubGlobal('getRouterParam', () => '00000000-0000-4000-8000-0000000000AA')
    expect(routeUuid({} as never)).toBe('00000000-0000-4000-8000-0000000000aa')
  })
})