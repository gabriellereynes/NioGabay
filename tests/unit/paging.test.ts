import { describe, expect, it, vi } from 'vitest'
import { readLimit, readPaging } from '../../server/utils/paging'
import { expectBadRequest } from '../helpers'

const eventWithQuery = (query: Record<string, unknown>) => {
  vi.stubGlobal('getQuery', () => query)
  return {} as never
}

describe('readLimit', () => {
  it('uses the default and caps at the maximum', () => {
    expect(readLimit(eventWithQuery({}), 20, 100)).toBe(20)
    expect(readLimit(eventWithQuery({ limit: '250' }), 20, 100)).toBe(100)
  })

  it('accepts array query values', () => {
    expect(readLimit(eventWithQuery({ limit: ['50'] }), 20, 100)).toBe(50)
  })

  it('rejects invalid limits', () => {
    expectBadRequest(
      () => readLimit(eventWithQuery({ limit: '2.5' }), 20, 100),
      'limit must be a whole number, 1 or more'
    )
  })
})

describe('readPaging', () => {
  it('defaults limit and offset', () => {
    expect(readPaging(eventWithQuery({}), 20, 100)).toEqual({ limit: 20, offset: 0 })
  })

  it('reads valid paging values', () => {
    expect(readPaging(eventWithQuery({ limit: '50', offset: '20' }), 20, 100)).toEqual({
      limit: 50,
      offset: 20
    })
  })

  it('rejects negative offsets', () => {
    expectBadRequest(
      () => readPaging(eventWithQuery({ offset: '-1' }), 20, 100),
      'offset must be a whole number, 0 or more'
    )
  })
})