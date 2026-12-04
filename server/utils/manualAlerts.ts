import type { AlertCode, AlertRecord, Me } from '../../shared/types/api'
import { ALERT_COLUMNS, hydrateAlerts, type AlertRow } from './alertRecords'

const isAlertCode = (value: unknown): value is AlertCode =>
  value === 'yellow' || value === 'orange' || value === 'red'

export async function createManualAlert(admin: Pick<Me, 'id'>, input: unknown): Promise<AlertRecord> {
  const body: Record<string, unknown> =
    typeof input === 'object' && input !== null ? input as Record<string, unknown> : {}
  const message = typeof body.message === 'string' ? body.message.trim() : ''
  if (message.length < 1 || message.length > 320) {
    throw createError({ statusCode: 400, statusMessage: 'message must be 1 to 320 characters' })
  }

  const level = body.alert_level ?? null
  if (level !== null && !isAlertCode(level)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'alert_level must be yellow, orange, red or null'
    })
  }

  const db = serverSupabase()
  let levelId: number | null = null
  if (level !== null) {
    const { data, error } = await db
      .from('alert_levels')
      .select('id')
      .eq('code', level)
      .maybeSingle()
    if (error) {
      console.error('manual alert: level lookup failed', error)
      throw createError({ statusCode: 500, statusMessage: 'Database error' })
    }
    if (!data) {
      throw createError({ statusCode: 400, statusMessage: `Unknown alert level: ${level}` })
    }
    levelId = data.id
  }

  const { data: row, error } = await db
    .from('alerts')
    .insert({
      source: 'manual',
      alert_level_id: levelId,
      sensor_id: null,
      reading_id: null,
      message,
      created_by: admin.id
    })
    .select(ALERT_COLUMNS)
    .single()
  if (error || !row) {
    console.error('manual alert: insert failed', error)
    throw createError({ statusCode: 500, statusMessage: 'Could not save the alert' })
  }

  const record = (await hydrateAlerts([row as AlertRow]))[0]
  if (!record) {
    throw createError({ statusCode: 500, statusMessage: 'Could not load the alert' })
  }
  return record
}
