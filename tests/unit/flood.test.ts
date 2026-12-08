import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { hashDeviceKey } from '../../server/utils/flood'

describe('hashDeviceKey', () => {
  it('creates a stable SHA-256 hex hash', () => {
    expect(hashDeviceKey('device-key')).toBe(hashDeviceKey('device-key'))
    expect(hashDeviceKey('device-key')).toMatch(/^[a-f0-9]{64}$/)
  })

  it('matches a known SHA-256 value', () => {
    const expected = createHash('sha256').update('device-key').digest('hex')
    expect(hashDeviceKey('device-key')).toBe(expected)
  })

  it('produces different hashes for different keys', () => {
    expect(hashDeviceKey('device-key')).not.toBe(hashDeviceKey('other-key'))
  })
})