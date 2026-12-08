// Shared by GET /api/public/status and GET /api/staff/status.
// Builds the "current flood status" from the database. Server-side only.
import type { AlertLevel, AlertLevelCode, FloodStatus } from '../../shared/types/api'

const CM_PER_FOOT = 30.48
export const OFFLINE_AFTER_MINUTES = 5 // no reading for this long = sensor offline
export const isSensorOnline = (recordedAt: string | null, now: number = Date.now()): boolean => {
  if (!recordedAt) return false
  const recordedMs = new Date(recordedAt).getTime()
  if (!Number.isFinite(recordedMs)) return false
  return now - recordedMs <= OFFLINE_AFTER_MINUTES * 60_000
}

const round1 = (n: number) => Math.round(n * 10) / 10

export interface SensorRow {
  id: string
  name: string
  location_description: string | null
  mount_height_cm: number | null
  is_active: boolean
}

export interface LatestReading {
  id: number
  distance_cm: number
  water_level_cm: number
  recorded_at: string
}

export interface StatusParts {
  status: FloodStatus
  sensor: SensorRow | null
  latest: LatestReading | null
}

export const pickLevel = <T extends Pick<AlertLevel, 'level_cm'>>(
  levels: readonly T[],
  cm: number
): T | null => {
  if (!Number.isFinite(cm)) return null
  let found: T | null = null
  for (const l of levels) {
    if (l.level_cm <= cm && (!found || l.level_cm > found.level_cm)) found = l
  }
  return found
}

/** The three active alert thresholds, lowest first. */
export async function loadAlertLevels(): Promise<AlertLevel[]> {
  const { data, error } = await serverSupabase()
    .from('alert_levels')
    .select('id, code, label, level_ft, level_cm, description')
    .in('code', ['yellow', 'orange', 'red'])
    .order('level_cm')
  if (error) {
    console.error('alert_levels failed', error)
    throw createError({ statusCode: 500, statusMessage: 'Database error' })
  }
  const levels: AlertLevel[] = (data ?? []).map((l: any) => ({
    id: l.id,
    code: l.code,
    label: l.label,
    level_ft: Number(l.level_ft),
    level_cm: Number(l.level_cm),
    description: l.description ?? null
  }))
  levels.sort((a, b) => a.level_cm - b.level_cm) // lowest first, as the contract promises
  return levels
}

/** We have one sensor for now: the oldest active one. */
export async function loadStatus(): Promise<StatusParts> {
  const db = serverSupabase()

  const levels = await loadAlertLevels()

  const { data: sensorRow, error: sensorError } = await db
    .from('sensors')
    .select('id, name, location_description, mount_height_cm, is_active')
    .eq('is_active', true)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()
  if (sensorError) {
    console.error('status: sensors failed', sensorError)
    throw createError({ statusCode: 500, statusMessage: 'Database error' })
  }
  const sensor: SensorRow | null = sensorRow
    ? {
        id: sensorRow.id,
        name: sensorRow.name,
        location_description: sensorRow.location_description ?? null,
        mount_height_cm: sensorRow.mount_height_cm == null ? null : Number(sensorRow.mount_height_cm),
        is_active: sensorRow.is_active
      }
    : null

  let latest: LatestReading | null = null
  if (sensor) {
    const { data: row, error: readingError } = await db
      .from('readings')
      .select('id, distance_cm, water_level_cm, recorded_at')
      .eq('sensor_id', sensor.id)
      .order('recorded_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (readingError) {
      console.error('status: readings failed', readingError)
      throw createError({ statusCode: 500, statusMessage: 'Database error' })
    }
    if (row) {
      latest = {
        id: row.id,
        distance_cm: Number(row.distance_cm),
        water_level_cm: Number(row.water_level_cm),
        recorded_at: new Date(row.recorded_at).toISOString()
      }
    }
  }

  let status: FloodStatus
  if (!latest) {
    status = {
      sensor_online: false,
      last_reading_at: null,
      water_level_cm: null,
      water_level_ft: null,
      alert_level: 'normal',
      alert_label: 'No data',
      levels
    }
  } else {
    const level = pickLevel(levels, latest.water_level_cm)
    status = {
      sensor_online: isSensorOnline(latest.recorded_at),
      last_reading_at: latest.recorded_at,
      water_level_cm: latest.water_level_cm,
      water_level_ft: round1(latest.water_level_cm / CM_PER_FOOT),
      alert_level: (level?.code ?? 'normal') as AlertLevelCode,
      alert_label: level?.label ?? 'Normal',
      levels

      
    }
  }

  return { status, sensor, latest }
}