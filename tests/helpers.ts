import { expect } from 'vitest'

export const expectBadRequest = (fn: () => unknown, statusMessage: string) => {
  let error: unknown
  try { fn() } catch (e) { error = e }
  expect(error, 'expected a 400 error to be thrown').toMatchObject({ statusCode: 400, statusMessage })
}