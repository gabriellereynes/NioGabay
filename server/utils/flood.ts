import { createHash } from 'node:crypto'

export const hashDeviceKey = (key: string): string =>
  createHash('sha256').update(key).digest('hex')