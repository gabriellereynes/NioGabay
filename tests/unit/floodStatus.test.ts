import { afterEach, describe, expect, it, vi } from 'vitest'
import { OFFLINE_AFTER_MINUTES, isSensorOnline, pickLevel } from '../../server/utils/floodStatus'
import type { AlertLevel } from '../../shared/types/api'

// Barangay-confirmed thresholds (Nov 24): 1 ft, 2 ft, 3 ft
const levels: AlertLevel[] = [
  { id: 1, code: 'yellow', label: 'Yellow - Warning', level_ft: 1, level_cm: 30.48, description: 'Warning' },
  { id: 2, code: 'orange', label: 'Orange - Alert', level_ft: 2, level_cm: 60.96, description: 'Alert' },
  { id: 3, code: 'red', label: 'Red - Critical', level_ft: 3, level_cm: 91.44, description: 'Critical' }
]

describe('pickLevel', () => {
  it('returns null (normal) below the lowest threshold', () => {
    expect(pickLevel(levels, 30.47)).toBeNull()
    expect(pickLevel(levels, 0)).toBeNull()
  })

  it('selects each level at its exact threshold', () => {
    expect(pickLevel(levels, 30.48)?.code).toBe('yellow')
    expect(pickLevel(levels, 60.96)?.code).toBe('orange')
    expect(pickLevel(levels, 91.44)?.code).toBe('red')
  })

  it('stays on the lower level between thresholds', () => {
    expect(pickLevel(levels, 60.95)?.code).toBe('yellow')
    expect(pickLevel(levels, 91.43)?.code).toBe('orange')
  })

  it('returns red for readings above the highest threshold', () => {
    expect(pickLevel(levels, 150)?.code).toBe('red')
  })

  it('works when levels are not sorted', () => {
    const shuffled = [levels[2]!, levels[0]!, levels[1]!]
    expect(pickLevel(shuffled, 70)?.code).toBe('orange')
    expect(pickLevel(shuffled, 100)?.code).toBe('red')
  })

  it('returns null when there are no levels configured', () => {
    expect(pickLevel([], 200)).toBeNull()
  })

  it('treats invalid sensor readings as no alert', () => {
    expect(pickLevel(levels, Number.NaN)).toBeNull()
    expect(pickLevel(levels, Number.POSITIVE_INFINITY)).toBeNull()
    expect(pickLevel(levels, -5)).toBeNull()
  })

  it('accepts level rows with only the threshold fields', () => {
    const minimal = [{ id: 1, code: 'yellow', level_cm: 30.48 }]
    expect(pickLevel(minimal, 40)).toEqual({ id: 1, code: 'yellow', level_cm: 30.48 })
  })
})

describe('isSensorOnline', () => {
  const NOW = Date.parse('2026-12-08T05:00:00.000Z')
  const msAgo = (ms: number) => new Date(NOW - ms).toISOString()

  afterEach(() => {
    vi.useRealTimers()
  })

  it('uses a 5-minute offline limit', () => {
    expect(OFFLINE_AFTER_MINUTES).toBe(5)
  })

  it('is online for a fresh reading', () => {
    expect(isSensorOnline(msAgo(0), NOW)).toBe(true)
    expect(isSensorOnline(msAgo(4 * 60_000 + 59_000), NOW)).toBe(true)
  })

  it('is still online at exactly 5 minutes', () => {
    expect(isSensorOnline(msAgo(5 * 60_000), NOW)).toBe(true)
  })

  it('goes offline just past 5 minutes', () => {
    expect(isSensorOnline(msAgo(5 * 60_000 + 1_000), NOW)).toBe(false)
    expect(isSensorOnline(msAgo(60 * 60_000), NOW)).toBe(false)
  })

  it('treats missing or invalid timestamps as offline', () => {
    expect(isSensorOnline(null, NOW)).toBe(false)
    expect(isSensorOnline('not a date', NOW)).toBe(false)
  })

  it('uses the current time by default', () => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
    expect(isSensorOnline(msAgo(60_000))).toBe(true)
    expect(isSensorOnline(msAgo(10 * 60_000))).toBe(false)
  })
})