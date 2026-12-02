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
    showCancelButton: true,
    confirmButtonText: 'Yes, acknowledge it',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#087f82',
    cancelButtonColor: '#6f7d83'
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
</script>

<template>
  <article class="panel">
    <div class="panel-heading">
      <div><span class="eyebrow">RECENT ALERTS</span><h2>Review and acknowledge</h2></div>
      <slot name="action" />
    </div>
    <ErrorNotice v-if="actionError" :message="actionError" />
    <ErrorNotice v-if="errorMessage" :message="errorMessage" />
    <div v-if="pending && !alerts.length" class="alert-state">Loading alerts...</div>
    <div v-else-if="errorMessage && !alerts.length" class="alert-state">Alerts could not be loaded.</div>
    <div v-else-if="!alerts.length" class="alert-state">No alerts yet.</div>
    <template v-else>
      <div class="alert-list">
        <div v-for="alert in alerts" :key="alert.id" class="alert-row">
          <span
            v-if="alert.alert_level === null"
            class="level-pill notice-pill"
          >Notice</span>
          <span
            v-else
            class="level-pill"
            :class="`level-${alert.alert_level}`"
          >{{ alert.alert_label ?? 'Alert' }}</span>
          <div class="alert-copy">
            <small class="tag alert-source">
              <svg v-if="alert.source === 'sensor'" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" />
                <path d="M4.5 4.5a5 5 0 0 0 0 7m7-7a5 5 0 0 1 0 7M2.5 2.5a8 8 0 0 0 0 11m11-11a8 8 0 0 1 0 11" />
              </svg>
              <svg v-else viewBox="0 0 16 16" aria-hidden="true">
                <circle cx="8" cy="5" r="2.5" />
                <path d="M3 14c.4-2.6 2.2-4 5-4s4.6 1.4 5 4" />
              </svg>
              {{ alert.source === 'sensor' ? 'Automatic' : 'Manual' }}
            </small>
            <p>{{ alert.message }}</p>
            <small v-if="alert.source === 'manual'">by {{ alert.created_by_name ?? 'Unknown admin' }}</small>
            <small>Triggered {{ formatTime(alert.triggered_at) }}</small>
            <small v-if="alert.acknowledged_at">
              Acknowledged by {{ alert.acknowledged_by_name ?? 'Unknown user' }} · {{ formatTime(alert.acknowledged_at) }}
            </small>
            <small v-else>Not acknowledged yet</small>
          </div>
          <button
            v-if="!alert.acknowledged_at"
            class="button secondary"
            :disabled="acknowledgingIds.includes(alert.id)"
            @click="acknowledge(alert.id)"
          >
            {{ acknowledgingIds.includes(alert.id) ? 'Acknowledging...' : 'Acknowledge' }}
          </button>
          <span v-else class="acknowledged">Acknowledged</span>
        </div>
      </div>
      <div class="alert-pagination">
        <label>Per page
          <select v-model.number="limit">
            <option :value="10">10</option>
            <option :value="20">20</option>
            <option :value="50">50</option>
          </select>
        </label>
        <span>Page {{ page }} of {{ totalPages }} · {{ total }} alerts</span>
        <div>
          <button class="button secondary" :disabled="page <= 1" @click="previousPage">Previous</button>
          <button class="button secondary" :disabled="page >= totalPages" @click="nextPage">Next</button>
        </div>
      </div>
    </template>
  </article>
</template>
