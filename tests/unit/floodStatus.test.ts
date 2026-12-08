import { describe, expect, it } from 'vitest'
import { OFFLINE_AFTER_MINUTES, pickLevel } from '../../server/utils/floodStatus'
import type { AlertLevel } from '../../shared/types/api'

const levels: AlertLevel[] = [
  { id: 1, code: 'yellow', label: 'Yellow - Warning', level_ft: 1, level_cm: 30.5, description: 'Warning' },
  { id: 2, code: 'orange', label: 'Orange - Alert', level_ft: 3, level_cm: 91.4, description: 'Alert' },
  { id: 3, code: 'red', label: 'Red - Critical', level_ft: 4, level_cm: 121.9, description: 'Critical' }
]

describe('pickLevel', () => {
  it('returns null (normal) below the lowest threshold', () => {
    expect(pickLevel(levels, 30.49)).toBeNull()
    expect(pickLevel(levels, 0)).toBeNull()
  })

  it('selects each level at its exact threshold', () => {
    expect(pickLevel(levels, 30.5)?.code).toBe('yellow')
    expect(pickLevel(levels, 91.4)?.code).toBe('orange')
    expect(pickLevel(levels, 121.9)?.code).toBe('red')
  })

  it('stays on the lower level between thresholds', () => {
    expect(pickLevel(levels, 91.39)?.code).toBe('yellow')
    expect(pickLevel(levels, 121.89)?.code).toBe('orange')
  })

  it('returns red for readings above the highest threshold', () => {
    expect(pickLevel(levels, 150)?.code).toBe('red')
  })

  it('works when levels are not sorted', () => {
    const shuffled = [levels[2]!, levels[0]!, levels[1]!]
    expect(pickLevel(shuffled, 100)?.code).toBe('orange')
    expect(pickLevel(shuffled, 130)?.code).toBe('red')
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
    const minimal = [{ id: 1, code: 'yellow', level_cm: 30.5 }]
    expect(pickLevel(minimal, 40)).toEqual({ id: 1, code: 'yellow', level_cm: 30.5 })
  })
})

describe('offline threshold', () => {
  it('marks devices offline after 5 minutes without readings', () => {
    expect(OFFLINE_AFTER_MINUTES).toBe(5)
  })
})