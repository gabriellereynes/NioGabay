<script setup lang="ts">
import Swal from 'sweetalert2'

const emit = defineEmits<{ acknowledged: [] }>()
const {
  items: alerts,
  total,
  limit,
  page,
  totalPages,
  pending,
  errorMessage,
  refresh,
  previousPage,
  nextPage,
  acknowledge: acknowledgeAlert
} = useAlerts()
defineExpose({ refresh })
const actionError = ref('')
const acknowledgingIds = ref<number[]>([])

const requestErrorMessage = (error: unknown) => {
  const requestError = error as {
    data?: { statusMessage?: string }
    statusMessage?: string
    message?: string
  }
  return requestError.data?.statusMessage
    ?? requestError.statusMessage
    ?? requestError.message
    ?? 'Unable to acknowledge alert.'
}

const acknowledge = async (id: number) => {
  const result = await Swal.fire({
    title: 'Acknowledge alert?',
    text: 'Are you sure you want to acknowledge this alert?',
    icon: 'warning',
    background: '#082032',
    color: '#ffffff',
    showCancelButton: true,
    confirmButtonText: 'Yes, acknowledge it',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#4E8D9C',
    cancelButtonColor: '#1e3a52'
  })

  if (!result.isConfirmed) return

  acknowledgingIds.value = [...acknowledgingIds.value, id]
  actionError.value = ''
  try {
    await acknowledgeAlert(id)
    emit('acknowledged')
  } catch (error: unknown) {
    actionError.value = requestErrorMessage(error)
  } finally {
    acknowledgingIds.value = acknowledgingIds.value.filter(alertId => alertId !== id)
  }
}

const formatTime = (value: string) =>
  new Date(value).toLocaleString('en-PH', { timeZone: 'Asia/Manila' })

const getSeverityClass = (level: string | null) => {
  if (!level) return 'border-[#4E8D9C]/40 bg-[#4E8D9C]/15 text-[#EDF7BD]'
  const classes: Record<string, string> = {
    normal: 'border-[#85C79A]/40 bg-[#85C79A]/15 text-[#85C79A]',
    yellow: 'border-[#EDF7BD]/40 bg-[#EDF7BD]/15 text-[#EDF7BD]',
    orange: 'border-amber-400/40 bg-amber-500/15 text-amber-300',
    red: 'border-red-400/40 bg-red-500/15 text-red-300'
  }
  return classes[level] ?? 'border-[#4E8D9C]/40 bg-[#4E8D9C]/15 text-white'
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-end">
      <div>
        <span class="block text-xs font-bold uppercase tracking-widest text-[#4E8D9C]">
          Recent Alerts
        </span>
        <h2 class="mt-0.5 text-xl font-extrabold text-white">
          Review and acknowledge
        </h2>
      </div>
      <slot name="action" />
    </div>

    <ErrorNotice v-if="actionError" :message="actionError" />
    <ErrorNotice v-if="errorMessage" :message="errorMessage" />

    <div
      v-if="pending && !alerts.length"
      class="py-10 text-sm text-[#4E8D9C]"
    >
      Loading alerts...
    </div>

    <div
      v-else-if="errorMessage && !alerts.length"
      class="py-10 text-sm text-red-300"
    >
      Alerts could not be loaded.
    </div>

    <div
      v-else-if="!alerts.length"
      class="py-10 text-sm text-[#4E8D9C]"
    >
      No alerts yet.
    </div>

    <template v-else>
      <div class="divide-y divide-white/10">
        <div
          v-for="alert in alerts"
          :key="alert.id"
          class="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center"
        >
          <div class="min-w-0 flex-1 space-y-2">
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="inline-flex items-center rounded-sm border px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider"
                :class="getSeverityClass(alert.alert_level)"
              >
                {{ alert.alert_level === null ? 'Notice' : (alert.alert_label ?? 'Alert') }}
              </span>

              <span class="inline-flex items-center gap-1.5 rounded-sm border border-white/15 bg-[#082032] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#EDF7BD]">
                <svg
                  v-if="alert.source === 'sensor'"
                  class="h-3.5 w-3.5 text-[#85C79A]"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  aria-hidden="true"
                >
                  <path d="M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" />
                  <path d="M4.5 4.5a5 5 0 0 0 0 7m7-7a5 5 0 0 1 0 7M2.5 2.5a8 8 0 0 0 0 11m11-11a8 8 0 0 1 0 11" />
                </svg>
                <svg
                  v-else
                  class="h-3.5 w-3.5 text-[#4E8D9C]"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  aria-hidden="true"
                >
                  <circle cx="8" cy="5" r="2.5" />
                  <path d="M3 14c.4-2.6 2.2-4 5-4s4.6 1.4 5 4" />
                </svg>
                {{ alert.source === 'sensor' ? 'Automatic' : 'Manual' }}
              </span>

              <span class="text-xs text-[#4E8D9C]">
                {{ formatTime(alert.triggered_at) }}
              </span>
            </div>

            <p class="break-words text-sm font-semibold leading-relaxed text-white sm:text-base">
              {{ alert.message }}
            </p>

            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/55">
              <span v-if="alert.source === 'manual'">
                Created by <strong class="font-semibold text-white/80">{{ alert.created_by_name ?? 'Unknown admin' }}</strong>
              </span>
              <span v-if="alert.acknowledged_at" class="text-[#85C79A]">
                Acknowledged by {{ alert.acknowledged_by_name ?? 'Unknown user' }} · {{ formatTime(alert.acknowledged_at) }}
              </span>
              <span v-else class="text-amber-300/85">
                Not acknowledged yet
              </span>
            </div>
          </div>

          <div class="shrink-0">
            <button
              v-if="!alert.acknowledged_at"
              type="button"
              :disabled="acknowledgingIds.includes(alert.id)"
              class="rounded-sm border border-[#EDF7BD]/40 bg-[#082032] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#EDF7BD] transition hover:border-[#85C79A] hover:bg-[#123458] disabled:opacity-50"
              @click="acknowledge(alert.id)"
            >
              {{ acknowledgingIds.includes(alert.id) ? 'Acknowledging...' : 'Acknowledge' }}
            </button>

            <span
              v-else
              class="inline-flex items-center gap-1.5 rounded-sm border border-[#85C79A]/30 bg-[#85C79A]/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#85C79A]"
            >
              ✓ Acknowledged
            </span>
          </div>
        </div>
      </div>

      <div class="flex flex-col justify-between gap-4 border-t border-white/10 pt-5 text-xs text-white/70 sm:flex-row sm:items-center">
        <label class="inline-flex items-center gap-2">
          <span>Per page</span>
          <select
            v-model.number="limit"
            class="rounded-sm border border-white/15 bg-[#082032] px-2.5 py-1.5 text-xs font-bold text-white focus:border-[#85C79A] focus:outline-none"
          >
            <option :value="10">10</option>
            <option :value="20">20</option>
            <option :value="50">50</option>
          </select>
        </label>

        <span class="font-medium text-[#4E8D9C]">
          Page <strong class="text-white">{{ page }}</strong> of <strong class="text-white">{{ totalPages }}</strong> · {{ total }} alerts
        </span>

        <div class="inline-flex items-center gap-2">
          <button
            type="button"
            :disabled="page <= 1"
            class="rounded-sm border border-white/15 bg-[#082032] px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-white transition hover:border-[#85C79A]/50 hover:text-[#EDF7BD] disabled:cursor-not-allowed disabled:opacity-40"
            @click="previousPage"
          >
            Previous
          </button>
          <button
            type="button"
            :disabled="page >= totalPages"
            class="rounded-sm border border-white/15 bg-[#082032] px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-white transition hover:border-[#85C79A]/50 hover:text-[#EDF7BD] disabled:cursor-not-allowed disabled:opacity-40"
            @click="nextPage"
          >
            Next
          </button>
        </div>
      </div>
    </template>
  </div>
</template>