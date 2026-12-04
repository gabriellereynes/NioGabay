// POST /api/admin/alerts   body: ManualAlertInput   returns: AlertRecord (201)   (admin only)
import type { AlertRecord } from '../../../shared/types/api'
import { createManualAlert } from '../../utils/manualAlerts'

export default defineEventHandler(async (event): Promise<AlertRecord> => {
  const admin = await requireUser(event, ['admin'])
  const input = await readBody(event)
  const alert = await createManualAlert(admin, input)
  setResponseStatus(event, 201)
  return alert
})
