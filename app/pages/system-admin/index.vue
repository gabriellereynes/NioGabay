<script setup lang="ts">
import Swal from 'sweetalert2'
import type { AlertCode, AlertLevel, ManualAlertInput, ReadingRange } from '~~/shared/types/api'

definePageMeta({ layout: 'system-admin', middleware: 'admin', allowedRoles: ['admin'] })

useHead({
  title: 'Admin Command | NioGabay'
})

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
  timerProgressBar: true,
  background: '#082032',
  color: '#EDF7BD'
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
    background: '#082032',
    color: '#ffffff',
    html: `
      <label for="alert-level-ft" style="display:block;text-align:left;font-size:0.875rem;color:#85C79A;margin-bottom:0.5rem;">
        Threshold (feet)
        <input id="alert-level-ft" class="swal2-input" style="background:#041926;color:#EDF7BD;border-color:#4E8D9C;margin:0.5rem 0 0;width:100%;" type="number" min="0.01" max="30" step="0.01" required value="${level.level_ft}">
      </label>
    `,
    showCancelButton: true,
    confirmButtonText: 'Continue',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#4E8D9C',
    cancelButtonColor: '#1e3a52',
    focusConfirm: false,
    preConfirm: () => {
      const input = Swal.getPopup()?.querySelector<HTMLInputElement>('#alert-level-ft')
      if (!input?.value || !input.checkValidity()) {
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
    background: '#082032',
    color: '#ffffff',
    showCancelButton: true,
    confirmButtonText: 'Save threshold',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#4E8D9C',
    cancelButtonColor: '#1e3a52'
  })
  if (!confirmation.isConfirmed) return

  thresholdSaveInProgress.value = true
  try {
    await updateLevel(level.id, result.value)
    await refreshStatus()
    await toast.fire({ icon: 'success', title: 'Threshold updated.' })
  } catch (error) {
    await Swal.fire({
      title: 'Threshold not updated',
      text: requestErrorMessage(error),
      icon: 'error',
      background: '#082032',
      color: '#ffffff',
      confirmButtonColor: '#4E8D9C'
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
    background: '#082032',
    color: '#ffffff',
    html: `
      <div style="text-align:left;display:flex;flex-direction:column;gap:0.75rem;">
        <label for="manual-alert-level" style="font-size:0.85rem;color:#85C79A;">
          Alert level
          <select id="manual-alert-level" style="display:block;width:100%;margin-top:0.35rem;padding:0.55rem;border-radius:0.25rem;background:#041926;color:#ffffff;border:1px solid #4E8D9C;">
            <option value="">General notice</option>
            ${levelOptions}
          </select>
        </label>
        <label for="manual-alert-message" style="font-size:0.85rem;color:#85C79A;">
          Message
          <textarea id="manual-alert-message" maxlength="320" rows="4" required style="display:block;width:100%;margin-top:0.35rem;padding:0.55rem;border-radius:0.25rem;background:#041926;color:#ffffff;border:1px solid #4E8D9C;">${escapeHtml(prefill)}</textarea>
        </label>
        <small id="manual-alert-counter" style="color:#4E8D9C;text-align:right;">${prefill.length}/320</small>
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: 'Continue',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#4E8D9C',
    cancelButtonColor: '#1e3a52',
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
    background: '#082032',
    color: '#ffffff',
    showCancelButton: true,
    confirmButtonText: 'Create alert',
    cancelButtonText: 'Back',
    confirmButtonColor: '#4E8D9C',
    cancelButtonColor: '#1e3a52',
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

const getLevelPillClass = (code: string) => {
  const classes: Record<string, string> = {
    normal: 'bg-[#85C79A]/15 text-[#85C79A] border-[#85C79A]/30',
    yellow: 'bg-[#EDF7BD]/15 text-[#EDF7BD] border-[#EDF7BD]/30',
    orange: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    red: 'bg-red-500/15 text-red-300 border-red-400/30'
  }
  return classes[code] ?? 'bg-[#4E8D9C]/15 text-white border-[#4E8D9C]/30'
}

const getLevelDotClass = (code: string) => {
  const classes: Record<string, string> = {
    normal: 'bg-[#85C79A]',
    yellow: 'bg-[#EDF7BD]',
    orange: 'bg-amber-400',
    red: 'bg-red-500'
  }
  return classes[code] ?? 'bg-[#4E8D9C]'
}
</script>

<template>
  <div class="space-y-12">
    <div class="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div>
        <p class="text-xs font-bold uppercase tracking-widest text-[#85C79A]">
          Barangay Niog 1 • Telemetry Control
        </p>
        <h1 class="mt-1.5 text-3xl font-extrabold tracking-tight text-white">
          System Dashboard
        </h1>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <button
          type="button"
          :disabled="statusPending"
          class="rounded-sm border border-white/15 bg-[#082032] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white/85 transition hover:border-[#85C79A]/50 hover:text-[#EDF7BD] disabled:opacity-50"
          @click="refreshStatus()"
        >
          {{ statusPending ? 'Syncing...' : 'Refresh' }}
        </button>

        <button
          v-if="isAdmin"
          type="button"
          :disabled="manualAlertBusy || alertLevelsPending"
          class="rounded-sm bg-[#EDF7BD] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#041926] transition hover:bg-white disabled:opacity-50"
          @click="createManualAlert()"
        >
          + Manual Alert
        </button>
      </div>
    </div>

    <ErrorNotice v-if="statusError" :message="statusError" />

    <div
      v-if="statusPending && !status"
      class="py-12 text-sm text-[#4E8D9C]"
    >
      Loading live status...
    </div>

    <template v-if="status">
      <div
        v-if="isOffline"
        class="flex flex-col justify-between gap-4 bg-amber-950/25 px-5 py-4 text-sm text-amber-200 sm:flex-row sm:items-center"
      >
        <div>
          <strong class="font-bold text-amber-300">No recent data.</strong>
          Last update at {{ lastUpdated }}. The displayed level may be old.
        </div>
        <button
          v-if="isAdmin"
          type="button"
          :disabled="manualAlertBusy || alertLevelsPending"
          class="shrink-0 rounded-sm bg-amber-400 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#041926] transition hover:bg-amber-300 disabled:opacity-50"
          @click="createManualAlert(offlineAlertPrefill)"
        >
          Create manual alert
        </button>
      </div>

      <div
        v-if="status.sensor.mount_height_cm === null"
        class="border-l-2 border-red-400 bg-red-950/25 px-5 py-4 text-sm text-red-200"
      >
        <strong class="font-bold text-red-300">Mount height not set.</strong>
        Readings are not being accepted.
      </div>

      <section class="grid grid-cols-1 gap-8 border-y border-white/10 py-8 md:grid-cols-3 md:gap-10">
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-bold uppercase tracking-widest text-[#85C79A]">
              {{ isOffline ? 'Last Water Level' : 'Water Level' }}
            </span>
            <span
              class="inline-flex items-center rounded-sm border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider"
              :class="getLevelPillClass(status.alert_level)"
            >
              {{ status.alert_label }}
            </span>
          </div>

          <div v-if="hasData" class="flex items-baseline gap-2.5 pt-1">
            <span class="text-5xl font-black tabular-nums tracking-tight text-[#EDF7BD]">
              {{ status.water_level_ft }}
            </span>
            <span class="text-lg font-bold text-[#85C79A]">ft</span>
            <span class="ml-1 text-sm text-white/50">
              ({{ status.water_level_cm }} cm)
            </span>
          </div>
          <div v-else class="pt-2 text-2xl font-bold text-white/40">
            No data yet
          </div>

          <p class="text-xs text-[#4E8D9C]">
            Updated {{ lastUpdated }}
            <span v-if="status.latest_reading"> • Raw {{ status.latest_reading.distance_cm }} cm</span>
          </p>
        </div>

        <div class="space-y-3 md:border-l md:border-white/10 md:pl-10">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-bold uppercase tracking-widest text-[#4E8D9C]">
              Sensor Node
            </span>
            <span
              class="inline-flex items-center gap-1.5 text-xs font-bold"
              :class="status.sensor_online ? 'text-[#85C79A]' : 'text-red-400'"
            >
              <span
                class="h-2 w-2 rounded-full"
                :class="status.sensor_online ? 'bg-[#85C79A]' : 'bg-red-400'"
              ></span>
              {{ status.sensor_online ? 'Online' : 'Offline' }}
            </span>
          </div>

          <h2 class="pt-1 text-xl font-extrabold text-white">
            {{ status.sensor.name }}
          </h2>
          <p class="text-sm leading-relaxed text-white/65">
            {{ status.sensor.location_description }}
          </p>
        </div>

        <div class="space-y-3 md:border-l md:border-white/10 md:pl-10">
          <span class="block text-xs font-bold uppercase tracking-widest text-[#4E8D9C]">
            Unacknowledged Alerts
          </span>

          <div class="flex items-baseline justify-between pt-1">
            <span
              class="text-5xl font-black tabular-nums tracking-tight"
              :class="status.unacknowledged_alerts > 0 ? 'text-[#EDF7BD]' : 'text-white'"
            >
              {{ status.unacknowledged_alerts }}
            </span>

            <a
              href="#recent-alerts"
              class="text-xs font-bold uppercase tracking-wider text-[#85C79A] transition hover:text-[#EDF7BD]"
            >
              Review ↓
            </a>
          </div>

          <p class="text-xs text-white/55">
            {{ status.unacknowledged_alerts > 0 ? 'Pending staff acknowledgment' : 'No unacknowledged alerts' }}
          </p>
        </div>
      </section>

      <section class="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        <div class="space-y-5 lg:col-span-7">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span class="text-xs font-bold uppercase tracking-widest text-[#4E8D9C]">
                Water Level History
              </span>
              <h2 class="mt-0.5 text-lg font-extrabold text-white">
                Peak readings over time
              </h2>
            </div>

            <div class="inline-flex rounded-sm bg-[#082032] p-1 ring-1 ring-white/10">
              <button
                v-for="item in ranges"
                :key="item"
                type="button"
                class="rounded-sm px-2.5 py-1 text-xs font-bold uppercase tracking-wider transition"
                :class="range === item
                  ? 'bg-[#4E8D9C] text-[#041926]'
                  : 'text-white/60 hover:text-white'"
                @click="range = item"
              >
                {{ item }}
              </button>
            </div>
          </div>

          <div
            v-if="readingsPending && !hasPoints"
            class="flex h-64 items-center justify-center rounded-sm bg-[#082032]/70 text-sm text-[#4E8D9C]"
          >
            Loading readings...
          </div>
          <div
            v-else-if="readingsError && !hasPoints"
            class="rounded-sm border-l-2 border-red-400 bg-red-950/25 p-4 text-sm text-red-200"
          >
            {{ readingsError }}
          </div>
          <div
            v-else-if="!hasPoints"
            class="flex h-64 items-center justify-center rounded-sm bg-[#082032]/60 text-sm text-[#4E8D9C]"
          >
            No readings in this period.
          </div>
          <template v-else>
            <ErrorNotice v-if="readingsError" :message="readingsError" />
            <div class="rounded-sm bg-[#082032]/85 p-4 ring-1 ring-white/10">
              <LevelChart :chart-points="chartPoints" :levels="status.levels" />
            </div>
            <div class="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
              <span v-if="peak !== null" class="font-bold text-[#EDF7BD]">
                Peak: {{ (peak / 30.48).toFixed(2) }} ft ({{ peak.toFixed(1) }} cm)
              </span>
              <div class="flex flex-wrap items-center gap-4 text-white/70">
                <span v-for="level in status.levels" :key="level.id" class="inline-flex items-center gap-1.5">
                  <span class="h-2 w-2 rounded-full" :class="getLevelDotClass(level.code)"></span>
                  <span>{{ level.label }} · <strong class="text-white">{{ level.level_ft }} ft</strong></span>
                </span>
              </div>
            </div>
          </template>
        </div>

        <div class="space-y-5 lg:col-span-5">
          <div>
            <span class="text-xs font-bold uppercase tracking-widest text-[#4E8D9C]">
              Alert Levels
            </span>
            <h2 class="mt-0.5 text-lg font-extrabold text-white">
              Threshold guide
            </h2>
          </div>

          <ErrorNotice v-if="alertLevelsError" :message="alertLevelsError" />
          <div
            v-else-if="alertLevelsPending && !alertLevels.length"
            class="py-8 text-sm text-[#4E8D9C]"
          >
            Loading alert levels...
          </div>
          <div
            v-else-if="!alertLevels.length"
            class="py-8 text-sm text-[#4E8D9C]"
          >
            No alert levels available.
          </div>
          <div v-else class="divide-y divide-white/10 border-t border-white/10">
            <div
              v-for="level in alertLevels"
              :key="level.id"
              class="flex items-center justify-between gap-4 py-4"
            >
              <div class="flex min-w-0 items-start gap-3">
                <span
                  class="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                  :class="getLevelDotClass(level.code)"
                ></span>
                <div class="min-w-0">
                  <strong class="block text-sm font-bold text-white">
                    {{ level.label }}
                  </strong>
                  <small class="mt-0.5 block text-xs leading-relaxed text-white/60">
                    {{ level.description }}
                  </small>
                </div>
              </div>

              <div class="flex shrink-0 items-center gap-3.5">
                <b class="text-sm font-extrabold tabular-nums text-[#EDF7BD]">
                  {{ level.level_ft }} ft
                </b>
                <button
                  type="button"
                  :disabled="alertLevelsBusy || thresholdSaveInProgress"
                  :aria-label="`Edit ${level.label} threshold`"
                  class="rounded-sm bg-[#082032] px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-white/80 ring-1 ring-white/15 transition hover:text-[#EDF7BD] hover:ring-[#EDF7BD]/50 disabled:opacity-40"
                  @click="editThreshold(level)"
                >
                  Edit
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </template>

    <section id="recent-alerts" class="scroll-mt-24 border-t border-white/10 pt-10">
      <RecentAlerts ref="recentAlerts" @acknowledged="refreshStatus">
        <template #action>
          <div class="flex flex-wrap items-center gap-4">
            <button
              v-if="isAdmin"
              type="button"
              :disabled="manualAlertBusy || alertLevelsPending"
              class="rounded-sm bg-[#EDF7BD] px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#041926] transition hover:bg-white disabled:opacity-50"
              @click="createManualAlert()"
            >
              Create Manual Alert
            </button>
            <NuxtLink
              to="/system-admin/flood-reports"
              class="text-xs font-bold uppercase tracking-wider text-[#85C79A] transition hover:text-[#EDF7BD]"
            >
              View reports →
            </NuxtLink>
          </div>
        </template>
      </RecentAlerts>
    </section>
  </div>
</template>