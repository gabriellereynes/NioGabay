// Small helpers shared by the API routes 
import { createHash } from 'node:crypto'

export interface AlertLevel {
  id: number
  code: string
  label: string
  level_cm: number
}

export const hashDeviceKey = (key: string): string =>
  createHash('sha256').update(key).digest('hex')

export const pickAlertLevel = (
  levels: AlertLevel[],
  waterLevelCm: number
): AlertLevel | null => {
  let found: AlertLevel | null = null
  for (const level of levels) {
    if (level.level_cm <= waterLevelCm && (!found || level.level_cm > found.level_cm)) {
      found = level
    }
  }
  return found
}
