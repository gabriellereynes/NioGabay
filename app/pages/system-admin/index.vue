<script setup lang="ts">
import Swal from 'sweetalert2'
import type { AlertCode, AlertLevel, ManualAlertInput, ReadingRange } from '~~/shared/types/api'

definePageMeta({ layout: 'system-admin', middleware: 'admin', allowedRoles: ['admin'] })

const {
  status,
  isOffline,
  hasData,
  lastUpdated,
  errorMessage: statusError,
  pending: statusPending,
  refresh: refreshStatus
} = useFloodStatus({ staff: true })
const {
  levels: alertLevels,
  pending: alertLevelsPending,
  busy: alertLevelsBusy,
  errorMessage: alertLevelsError,
  updateLevel
} = useAlertLevels()
const range = ref<ReadingRange>('24h')
const {
  chartPoints,
  hasPoints,
  peak,
  errorMessage: readingsError,
  pending: readingsPending
} = useReadings({ staff: true, range })
const { me, refresh: refreshMe } = useAuth()
await refreshMe()
const isAdmin = computed(() => me.value?.role === 'admin')
const recentAlerts = ref<{ refresh: () => Promise<unknown> } | null>(null)
const manualAlertBusy = ref(false)
const thresholdSaveInProgress = ref(false)
const ranges: ReadingRange[] = ['24h', '7d', '30d', '90d']
const toast = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 3500,
  timerProgressBar: true
})

const requestErrorMessage = (error: unknown) => {
  const requestError = error as {
    data?: { statusMessage?: string }
    statusMessage?: string
    message?: string
  }
  return requestError.data?.statusMessage
    ?? requestError.statusMessage
    ?? requestError.message
    ?? 'Unable to update the alert threshold.'
}

const editThreshold = async (level: AlertLevel) => {
  if (thresholdSaveInProgress.value || alertLevelsBusy.value) return

  const result = await Swal.fire<number>({
    title: `Edit ${level.label} threshold`,
    html: `
      <label for="alert-level-ft">Threshold (feet)
        <input id="alert-level-ft" class="swal2-input" type="number" min="0.01" max="30" step="0.01" required value="${level.level_ft}">
      </label>
    `,
    showCancelButton: true,
    confirmButtonText: 'Continue',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#087f82',
    cancelButtonColor: '#6f7d83',
    focusConfirm: false,
    preConfirm: () => {
      const input = Swal.getPopup()?.querySelector<HTMLInputElement>('#alert-level-ft')
      if (!input || !input.value || !input.checkValidity()) {
        Swal.showValidationMessage('Enter a value above 0 and at most 30 ft, with up to two decimals.')
        return false
      }

      const value = Number(input.value)
      if (!Number.isFinite(value) || value <= 0 || value > 30) {
        Swal.showValidationMessage('Enter a value above 0 and at most 30 ft, with up to two decimals.')
        return false
      }

      return value
    }
  })

  if (!result.isConfirmed || result.value === undefined) return

  const confirmation = await Swal.fire({
    title: 'Confirm threshold change?',
    text: 'New readings will use the new threshold. Past alerts are not changed.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Save threshold',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#087f82',
    cancelButtonColor: '#6f7d83'
  })
  if (!confirmation.isConfirmed) return

  thresholdSaveInProgress.value = true
  try {
    await updateLevel(level.id, result.value)
    await refreshStatus()
  } catch (error) {
    await Swal.fire({
      title: 'Threshold not updated',
      text: requestErrorMessage(error),
      icon: 'error',
      confirmButtonColor: '#087f82'
    })
  } finally {
    thresholdSaveInProgress.value = false
  }
}

const formatTime = (value: string | null) => value ? new Date(value).toLocaleString('en-PH', { timeZone: 'Asia/Manila' }) : 'No reading yet'

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
})[character]!)

const manualAlertErrorMessage = (error: unknown) => {
  const requestError = error as {
    data?: { statusMessage?: string }
    statusMessage?: string
    message?: string
  }
  return requestError.data?.statusMessage
    ?? requestError.statusMessage
    ?? requestError.message
    ?? 'Unable to create the manual alert.'
}

const createManualAlert = async (prefill = '') => {
  if (!isAdmin.value || manualAlertBusy.value) return

  const levelOptions = alertLevels.value
    .map(level => `<option value="${level.code}">${escapeHtml(level.label)}</option>`)
    .join('')
  const result = await Swal.fire<{ message: string; alert_level: AlertCode | null }>({
    title: 'Create Manual Alert',
    html: `
      <div class="swal-form manual-alert-form">
        <label for="manual-alert-level">Alert level
          <select id="manual-alert-level">
            <option value="">General notice</option>
            ${levelOptions}
          </select>
        </label>
        <label for="manual-alert-message">Message
          <textarea id="manual-alert-message" maxlength="320" rows="4" required>${escapeHtml(prefill)}</textarea>
        </label>
        <small id="manual-alert-counter" class="field-counter">${prefill.length}/320</small>
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: 'Continue',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#087f82',
    cancelButtonColor: '#6f7d83',
    focusConfirm: false,
    didOpen: () => {
      const messageInput = Swal.getPopup()?.querySelector<HTMLTextAreaElement>('#manual-alert-message')
      const counter = Swal.getPopup()?.querySelector<HTMLElement>('#manual-alert-counter')
      messageInput?.addEventListener('input', () => {
        if (counter && messageInput) counter.textContent = `${messageInput.value.length}/320`
      })
    },
    preConfirm: () => {
      const popup = Swal.getPopup()
      const message = popup?.querySelector<HTMLTextAreaElement>('#manual-alert-message')?.value.trim() ?? ''
      const level = popup?.querySelector<HTMLSelectElement>('#manual-alert-level')?.value ?? ''
      if (message.length < 1 || message.length > 320) {
        Swal.showValidationMessage('Enter a message between 1 and 320 characters.')
        return false
      }
      const selectedLevel = alertLevels.value.find(option => option.code === level)?.code
      if (level && !selectedLevel) {
        Swal.showValidationMessage('Select an available alert level.')
        return false
      }
      return { message, alert_level: selectedLevel ?? null }
    }
  })

  if (!result.isConfirmed || !result.value) return

  const confirmation = await Swal.fire({
    title: 'Confirm manual alert?',
    text: 'This alert will appear on the dashboard for all staff and admins.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Create alert',
    cancelButtonText: 'Back',
    confirmButtonColor: '#087f82',
    cancelButtonColor: '#6f7d83',
    showLoaderOnConfirm: true,
    allowOutsideClick: () => !Swal.isLoading(),
    preConfirm: async () => {
      manualAlertBusy.value = true
      try {
        const body: ManualAlertInput = {
          ...result.value!,
          send_sms: false
        }
        await $fetch('/api/admin/alerts', { method: 'POST', body })
        await recentAlerts.value?.refresh()
        await refreshStatus()
        return true
      } catch (error) {
        Swal.showValidationMessage(manualAlertErrorMessage(error))
        return false
      } finally {
        manualAlertBusy.value = false
      }
    }
  })
  if (!confirmation.isConfirmed) return

  await toast.fire({ icon: 'success', title: 'Manual alert created.' })
}

const offlineAlertPrefill = computed(() => {
  const lastReadingAt = status.value?.last_reading_at
  if (!lastReadingAt) return 'Sensor offline. No data received yet.'
  return `Sensor offline. Last update: ${formatTime(lastReadingAt ?? null)}.`
})

</script>

<template>
  <section class="page-content">
    <ErrorNotice v-if="statusError" :message="statusError" />
    <div v-if="statusPending && !status" class="panel">Loading live status...</div>
    <template v-if="status">
    <div v-if="isOffline" class="offline-banner-row">
      <div class="offline-notice"><strong>No recent data.</strong> Last update at {{ lastUpdated }}. The displayed level may be old.</div>
      <button
        v-if="isAdmin"
        class="button primary-button"
        type="button"
        :disabled="manualAlertBusy || alertLevelsPending"
        @click="createManualAlert(offlineAlertPrefill)"
      >
        Create manual alert
      </button>
    </div>
    <div v-if="status.sensor.mount_height_cm === null" class="offline-notice"><strong>Mount height not set.</strong> Readings are not being accepted.</div>
    <div class="metric-grid">
      <article class="metric-card primary">
        <span class="eyebrow">{{ isOffline ? 'LAST REPORTED WATER LEVEL' : 'CURRENT WATER LEVEL' }}</span>
        <div class="metric-value"><template v-if="hasData">{{ status.water_level_ft }} <small>ft</small></template><template v-else>No data yet</template></div>
        <div class="metric-meta"><span class="level-pill" :class="`level-${status.alert_level}`">{{ status.alert_label }}</span><span>{{ lastUpdated }}</span><span v-if="hasData">{{ status.water_level_cm }} cm</span><span v-if="status.latest_reading">Raw distance: {{ status.latest_reading.distance_cm }} cm</span></div>
      </article>
      <article class="metric-card"><span class="eyebrow">SENSOR</span><div class="metric-title">{{ status.sensor.name }}</div><p>{{ status.sensor.location_description }}</p><span class="online-label" :class="{ offline: !status.sensor_online }">{{ status.sensor_online ? 'Online' : 'Offline' }}</span></article>
      <article class="metric-card"><span class="eyebrow">UNACKNOWLEDGED ALERTS</span><div class="metric-value">{{ status.unacknowledged_alerts }}</div><p>Review alerts below</p></article>
    </div>
    <div class="content-grid">
      <article class="panel chart-panel">
        <div class="panel-heading">
          <div><span class="eyebrow">WATER LEVEL HISTORY</span><h2>Peak readings over time</h2></div>
          <select v-model="range">
            <option v-for="item in ranges" :key="item" :value="item">{{ item }}</option>
          </select>
        </div>
        <div v-if="readingsPending && !hasPoints" class="chart-state">Loading readings...</div>
        <div v-else-if="readingsError && !hasPoints" class="chart-state error-notice">{{ readingsError }}</div>
        <div v-else-if="!hasPoints" class="chart-state">No readings in this period.</div>
        <template v-else>
          <ErrorNotice v-if="readingsError" :message="readingsError" />
          <LevelChart :chart-points="chartPoints" :levels="status.levels" />
          <div v-if="peak !== null" class="chart-summary">Peak: {{ (peak / 30.48).toFixed(2) }} ft ({{ peak.toFixed(1) }} cm)</div>
          <div class="chart-legend"><span>Water level</span><span v-for="level in status.levels" :key="level.id" class="legend-item">
  <span :class="`legend-${level.code}`">{{ level.label }}</span>
  · {{ level.level_ft }} ft
</span></div>
        </template>
      </article>
      <article class="panel">
        <div class="panel-heading">
          <div><span class="eyebrow">ALERT LEVELS</span><h2>Threshold guide</h2></div>
        </div>
        <ErrorNotice v-if="alertLevelsError" :message="alertLevelsError" />
        <div v-else-if="alertLevelsPending && !alertLevels.length" class="alert-state">Loading alert levels...</div>
        <div v-else-if="!alertLevels.length" class="alert-state">No alert levels available.</div>
        <div v-else class="level-list">
          <div v-for="level in alertLevels" :key="level.id" class="level-row">
            <span class="level-dot" :class="`level-${level.code}`"></span>
            <div>
              <strong>{{ level.label }}</strong>
              <small>{{ level.description }}</small>
            </div>
            <b>{{ level.level_ft }} ft</b>
            <button
              class="button secondary"
              type="button"
              :disabled="alertLevelsBusy || thresholdSaveInProgress"
              :aria-label="`Edit ${level.label} threshold`"
              @click="editThreshold(level)"
            >
              Edit
            </button>
          </div>
        </div>
      </article>
    </div>
    </template>
    <RecentAlerts ref="recentAlerts" @acknowledged="refreshStatus">
      <template #action>
        <div class="recent-alert-actions">
          <button
            v-if="isAdmin"
            class="button primary-button"
            type="button"
            :disabled="manualAlertBusy || alertLevelsPending"
            @click="createManualAlert()"
          >
            Create Manual Alert
          </button>
          <NuxtLink to="/system-admin/flood-reports" class="text-link">View reports →</NuxtLink>
        </div>
      </template>
    </RecentAlerts>
  </section>
</template>
