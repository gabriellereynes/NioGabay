import { describe, expect, it } from 'vitest'
import { RANGE_SECONDS, bucketSeconds } from '../../server/utils/readingsSeries'

describe('readings series configuration', () => {
  it('defines contract ranges in seconds', () => {
    expect(RANGE_SECONDS['24h']).toBe(86_400)
    expect(RANGE_SECONDS['7d']).toBe(604_800)
    expect(RANGE_SECONDS['30d']).toBe(2_592_000)
    expect(RANGE_SECONDS['90d']).toBe(7_776_000)
  })

  it('returns bucket sizes rounded up to whole minutes', () => {
    expect(bucketSeconds('24h')).toBe(300)
    expect(bucketSeconds('7d') % 60).toBe(0)
    expect(bucketSeconds('30d') % 60).toBe(0)
    expect(bucketSeconds('90d') % 60).toBe(0)
  })

  it('keeps the 24-hour chart below the 300-point response limit', () => {
    expect(RANGE_SECONDS['24h'] / bucketSeconds('24h')).toBeLessThanOrEqual(300)
  })
})
