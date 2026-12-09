<script setup lang="ts">
import Swal from 'sweetalert2'
import type {
  EvacuationCenter,
  EvacuationCenterInput
} from '~~/shared/types/api'

type OptionalNumber = number | '' | null
type CenterForm = Omit<EvacuationCenterInput, 'latitude' | 'longitude' | 'capacity'> & {
  latitude: OptionalNumber
  longitude: OptionalNumber
  capacity: OptionalNumber
}

definePageMeta({
  layout: 'system-admin',
  middleware: 'admin',
  allowedRoles: ['admin']
})

useHead({
  title: 'Evacuation Centers | NioGabay'
})

const {
  centers,
  pending,
  busy,
  errorMessage,
  statusCode,
  create,
  update,
  remove
} = useEvacuationCentersAdmin()

const showCreateForm = ref(false)
const statusFilter = ref<'all' | 'open' | 'closed'>('all')

const openCenters = computed(() => centers.value.filter(c => c.is_open))
const closedCenters = computed(() => centers.value.filter(c => !c.is_open))
const totalOpenCapacity = computed(() =>
  openCenters.value.reduce((sum, c) => sum + (c.capacity ?? 0), 0)
)

const emptyForm = (): CenterForm => ({
  name: '',
  address: '',
  latitude: null,
  longitude: null,
  capacity: null,
  contact_person: '',
  contact_number: '',
  is_open: false,
  notes: ''
})

const form = reactive<CenterForm>(emptyForm())
const mutationError = ref('')

const requestErrorMessage = (error: unknown, fallback: string) => {
  const typedError = error as {
    status?: number
    statusCode?: number
    data?: { statusMessage?: string }
    statusMessage?: string
    message?: string
  }
  if (typedError.statusCode === 403 || typedError.status === 403) {
    return "You don't have access to evacuation center management."
  }
  return typedError.data?.statusMessage
    ?? typedError.statusMessage
    ?? typedError.message
    ?? fallback
}

const optionalText = (value: string | null | undefined) => value?.trim() || null
const optionalNumber = (value: OptionalNumber): number | null =>
  value === '' || value === null ? null : value

const validateForm = (values: CenterForm = form): string | null => {
  const name = values.name.trim()
  if (!name || name.length > 120) return 'name must be 1 to 120 characters'
  if ((values.address?.length ?? 0) > 300) return 'address must be 300 characters or fewer'
  if ((values.contact_person?.length ?? 0) > 100) return 'contact_person must be 100 characters or fewer'
  if ((values.contact_number?.length ?? 0) > 40) return 'contact_number must be 40 characters or fewer'
  if ((values.notes?.length ?? 0) > 1000) return 'notes must be 1000 characters or fewer'

  if (values.latitude !== '' && values.latitude !== null
    && (!Number.isFinite(values.latitude) || values.latitude < -90 || values.latitude > 90)) {
    return 'latitude must be between -90 and 90'
  }
  if (values.longitude !== '' && values.longitude !== null
    && (!Number.isFinite(values.longitude) || values.longitude < -180 || values.longitude > 180)) {
    return 'longitude must be between -180 and 180'
  }
  if (values.capacity !== '' && values.capacity !== null
    && (!Number.isInteger(values.capacity) || values.capacity < 0 || values.capacity > 100_000)) {
    return 'capacity must be a whole number between 0 and 100000'
  }

  return null
}

const getPayload = (values: CenterForm): EvacuationCenterInput => ({
  name: values.name.trim(),
  address: optionalText(values.address),
  latitude: optionalNumber(values.latitude),
  longitude: optionalNumber(values.longitude),
  capacity: optionalNumber(values.capacity),
  contact_person: optionalText(values.contact_person),
  contact_number: optionalText(values.contact_number),
  is_open: values.is_open,
  notes: optionalText(values.notes)
})

const escapeHtml = (value: string | number | null) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;')

const summaryRow = (label: string, value: string | number | null) => `
  <div class="swal-center-summary-row">
    <strong>${escapeHtml(label)}</strong>
    <span>${value === null || value === '' ? 'Not provided' : escapeHtml(value)}</span>
  </div>
`

const summaryHtml = (center: EvacuationCenterInput) => `
  <div class="swal-center-summary">
    ${summaryRow('Name', center.name)}
    ${summaryRow('Address', center.address)}
    ${summaryRow('Latitude', center.latitude)}
    ${summaryRow('Longitude', center.longitude)}
    ${summaryRow('Capacity', center.capacity)}
    ${summaryRow('Contact person', center.contact_person)}
    ${summaryRow('Contact number', center.contact_number)}
    ${summaryRow('Availability', center.is_open ? 'Open' : 'Closed')}
    ${summaryRow('Notes', center.notes)}
  </div>
`

const submit = async () => {
  mutationError.value = validateForm() ?? ''
  if (mutationError.value) return

  const payload = getPayload(form)
  const confirmation = await Swal.fire({
    title: 'Confirm evacuation center details',
    background: '#082032',
    color: '#ffffff',
    html: summaryHtml(payload),
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'Confirm',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#4E8D9C',
    cancelButtonColor: '#1e3a52'
  })
  if (!confirmation.isConfirmed) return

  try {
    await create(payload)
    Object.assign(form, emptyForm())
    showCreateForm.value = false
  } catch (error) {
    mutationError.value = requestErrorMessage(error, 'Unable to save the evacuation center.')
  }
}

const editCenter = async (center: EvacuationCenter) => {
  mutationError.value = ''
  const result = await Swal.fire<EvacuationCenterInput>({
    title: 'Edit evacuation center',
    background: '#082032',
    color: '#ffffff',
    html: `
      <div class="swal-center-form">
        <label for="edit-center-name">Name *
          <input id="edit-center-name" class="swal2-input" maxlength="120" required value="${escapeHtml(center.name)}">
        </label>
        <label for="edit-center-address">Address
          <input id="edit-center-address" class="swal2-input" maxlength="300" value="${escapeHtml(center.address)}">
        </label>
        <div class="swal-center-form-row">
          <label for="edit-center-latitude">Latitude
            <input id="edit-center-latitude" class="swal2-input" type="number" min="-90" max="90" step="any" value="${center.latitude ?? ''}">
          </label>
          <label for="edit-center-longitude">Longitude
            <input id="edit-center-longitude" class="swal2-input" type="number" min="-180" max="180" step="any" value="${center.longitude ?? ''}">
          </label>
        </div>
        <label for="edit-center-capacity">Capacity
          <input id="edit-center-capacity" class="swal2-input" type="number" min="0" max="100000" step="1" value="${center.capacity ?? ''}">
        </label>
        <div class="swal-center-form-row">
          <label for="edit-center-contact-person">Contact person
            <input id="edit-center-contact-person" class="swal2-input" maxlength="100" value="${escapeHtml(center.contact_person)}">
          </label>
          <label for="edit-center-contact-number">Contact number
            <input id="edit-center-contact-number" class="swal2-input" maxlength="40" value="${escapeHtml(center.contact_number)}">
          </label>
        </div>
        <label for="edit-center-notes">Notes
          <textarea id="edit-center-notes" class="swal2-textarea" maxlength="1000" rows="4">${escapeHtml(center.notes)}</textarea>
        </label>
        <label for="edit-center-is-open" class="publish-field center-open-toggle">
          <input id="edit-center-is-open" type="checkbox" ${center.is_open ? 'checked' : ''}>
          Open to evacuees
        </label>
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: 'Save changes',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#4E8D9C',
    cancelButtonColor: '#1e3a52',
    focusConfirm: false,
    preConfirm: () => {
      const popup = Swal.getPopup()
      if (!popup) return false

      const name = popup.querySelector<HTMLInputElement>('#edit-center-name')
      const address = popup.querySelector<HTMLInputElement>('#edit-center-address')
      const latitude = popup.querySelector<HTMLInputElement>('#edit-center-latitude')
      const longitude = popup.querySelector<HTMLInputElement>('#edit-center-longitude')
      const capacity = popup.querySelector<HTMLInputElement>('#edit-center-capacity')
      const contactPerson = popup.querySelector<HTMLInputElement>('#edit-center-contact-person')
      const contactNumber = popup.querySelector<HTMLInputElement>('#edit-center-contact-number')
      const notes = popup.querySelector<HTMLTextAreaElement>('#edit-center-notes')
      const isOpen = popup.querySelector<HTMLInputElement>('#edit-center-is-open')

      if (!name || !address || !latitude || !longitude || !capacity
        || !contactPerson || !contactNumber || !notes || !isOpen) {
        Swal.showValidationMessage('Could not read the form. Please close and reopen the editor.')
        return false
      }

      const values: CenterForm = {
        name: name.value,
        address: address.value,
        latitude: latitude.value.trim() ? Number(latitude.value) : null,
        longitude: longitude.value.trim() ? Number(longitude.value) : null,
        capacity: capacity.value.trim() ? Number(capacity.value) : null,
        contact_person: contactPerson.value,
        contact_number: contactNumber.value,
        is_open: isOpen.checked,
        notes: notes.value
      }
      const validationMessage = validateForm(values)
      if (validationMessage) {
        Swal.showValidationMessage(validationMessage)
        return false
      }

      return getPayload(values)
    }
  })

  if (!result.isConfirmed || !result.value) return

  try {
    await update(center.id, result.value)
  } catch (error) {
    mutationError.value = requestErrorMessage(error, 'Unable to update the evacuation center.')
  }
}

const toggleCenter = async (center: EvacuationCenter, event: Event) => {
  if (!(event.target instanceof HTMLInputElement)) return

  const toggle = event.target
  const isOpen = toggle.checked
  mutationError.value = ''
  try {
    await update(center.id, { is_open: isOpen })
  } catch (error) {
    toggle.checked = center.is_open
    mutationError.value = requestErrorMessage(error, 'Unable to update center availability.')
  }
}

const deleteCenter = async (center: EvacuationCenter) => {
  mutationError.value = ''
  const confirmation = await Swal.fire({
    title: 'Are you sure?',
    text: `Permanently remove "${center.name}"? To keep it listed but unavailable, close it instead.`,
    icon: 'warning',
    background: '#082032',
    color: '#ffffff',
    showCancelButton: true,
    confirmButtonText: 'Yes, delete it',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#dc2626',
    cancelButtonColor: '#1e3a52'
  })
  if (!confirmation.isConfirmed) return

  try {
    await remove(center.id)
  } catch (error) {
    mutationError.value = requestErrorMessage(error, 'Unable to delete the evacuation center.')
  }
}
</script>

<template>
  <div class="space-y-8">
    <div class="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div>
        <p class="text-xs font-bold uppercase tracking-widest text-[#85C79A]">
          Barangay Niog 1 • Shelter Operations
        </p>
        <h1 class="mt-1.5 text-3xl font-extrabold tracking-tight text-white">
          Evacuation Centers
        </h1>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <NuxtLink
          to="/system-admin"
          class="rounded-sm border border-white/15 bg-[#082032] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white/85 transition hover:border-[#85C79A]/50 hover:text-[#EDF7BD]"
        >
          ← Overview
        </NuxtLink>

        <button
          type="button"
          class="cursor-pointer rounded-sm px-4 py-2 text-xs font-extrabold uppercase tracking-wider transition"
          :class="showCreateForm
            ? 'border border-white/20 bg-[#082032] text-white/85 hover:text-white'
            : 'bg-[#EDF7BD] text-[#041926] hover:bg-white'"
          @click="showCreateForm = !showCreateForm"
        >
          {{ showCreateForm ? 'Close Form' : '+ Add Center' }}
        </button>
      </div>
    </div>

    <ErrorNotice v-if="mutationError" :message="mutationError" />
    <ErrorNotice
      v-else-if="statusCode === 403"
      message="You don't have access to evacuation center management."
    />

    <section
      v-if="showCreateForm"
      class="rounded-sm bg-[#082032] p-6 ring-1 ring-[#85C79A]/30"
    >
      <div class="mb-5 flex items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <span class="text-xs font-bold uppercase tracking-widest text-[#85C79A]">
            New Center
          </span>
          <h2 class="mt-0.5 text-lg font-extrabold text-white">
            Add an evacuation center
          </h2>
        </div>

        <button
          type="button"
          class="text-xs font-bold uppercase tracking-wider text-white/60 transition hover:text-white"
          @click="showCreateForm = false"
        >
          Cancel ✕
        </button>
      </div>

      <form class="space-y-4" @submit.prevent="submit">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div class="md:col-span-6">
            <label for="center-form-name" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
              Name *
            </label>
            <input
              id="center-form-name"
              v-model="form.name"
              required
              maxlength="120"
              placeholder="e.g., Niog Elementary School"
              class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white placeholder-white/30 transition focus:border-[#85C79A] focus:outline-none"
            >
          </div>

          <div class="md:col-span-6">
            <label for="center-form-address" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
              Address
            </label>
            <input
              id="center-form-address"
              v-model="form.address"
              maxlength="300"
              placeholder="Street, zone, or landmark..."
              class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white placeholder-white/30 transition focus:border-[#85C79A] focus:outline-none"
            >
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label for="center-form-latitude" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
              Latitude
            </label>
            <input
              id="center-form-latitude"
              v-model.number="form.latitude"
              type="number"
              min="-90"
              max="90"
              step="any"
              placeholder="14.4445"
              class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm tabular-nums text-white placeholder-white/30 transition focus:border-[#85C79A] focus:outline-none"
            >
          </div>

          <div>
            <label for="center-form-longitude" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
              Longitude
            </label>
            <input
              id="center-form-longitude"
              v-model.number="form.longitude"
              type="number"
              min="-180"
              max="180"
              step="any"
              placeholder="120.9558"
              class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm tabular-nums text-white placeholder-white/30 transition focus:border-[#85C79A] focus:outline-none"
            >
          </div>

          <div>
            <label for="center-form-capacity" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
              Capacity
            </label>
            <input
              id="center-form-capacity"
              v-model.number="form.capacity"
              type="number"
              min="0"
              max="100000"
              step="1"
              placeholder="e.g., 250"
              class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm tabular-nums text-white placeholder-white/30 transition focus:border-[#85C79A] focus:outline-none"
            >
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label for="center-form-contact-person" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
              Contact person
            </label>
            <input
              id="center-form-contact-person"
              v-model="form.contact_person"
              maxlength="100"
              placeholder="Site coordinator name"
              class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white placeholder-white/30 transition focus:border-[#85C79A] focus:outline-none"
            >
          </div>

          <div>
            <label for="center-form-contact-number" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
              Contact number
            </label>
            <input
              id="center-form-contact-number"
              v-model="form.contact_number"
              maxlength="40"
              placeholder="09XX XXX XXXX"
              class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white placeholder-white/30 transition focus:border-[#85C79A] focus:outline-none"
            >
          </div>
        </div>

        <div>
          <label for="center-form-notes" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
            Notes
          </label>
          <textarea
            id="center-form-notes"
            v-model="form.notes"
            maxlength="1000"
            rows="3"
            placeholder="Special instructions, accessibility notes, or supplies available..."
            class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white placeholder-white/30 transition focus:border-[#85C79A] focus:outline-none"
          />
        </div>

        <div class="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
          <label for="center-form-is-open" class="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-white">
            <input
              id="center-form-is-open"
              v-model="form.is_open"
              type="checkbox"
              class="h-4 w-4 accent-[#85C79A]"
            >
            Open to evacuees immediately
          </label>

          <button
            type="submit"
            :disabled="busy"
            class="cursor-pointer rounded-sm bg-[#EDF7BD] px-5 py-2 text-xs font-extrabold uppercase tracking-wider text-[#041926] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {{ busy ? 'Saving...' : 'Create center' }}
          </button>
        </div>
      </form>
    </section>

    <div class="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
      <div class="inline-flex rounded-sm bg-[#082032] p-1 ring-1 ring-white/10">
        <button
          type="button"
          class="rounded-sm px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition"
          :class="statusFilter === 'all' ? 'bg-[#4E8D9C] text-[#041926]' : 'text-white/65 hover:text-white'"
          @click="statusFilter = 'all'"
        >
          All ({{ centers.length }})
        </button>
        <button
          type="button"
          class="rounded-sm px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition"
          :class="statusFilter === 'open' ? 'bg-[#85C79A] text-[#041926]' : 'text-white/65 hover:text-white'"
          @click="statusFilter = 'open'"
        >
          Open ({{ openCenters.length }})
        </button>
        <button
          type="button"
          class="rounded-sm px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition"
          :class="statusFilter === 'closed' ? 'bg-[#EDF7BD] text-[#041926]' : 'text-white/65 hover:text-white'"
          @click="statusFilter = 'closed'"
        >
          Closed ({{ closedCenters.length }})
        </button>
      </div>

      <span class="text-xs font-semibold text-[#4E8D9C]">
        Active Capacity: <strong class="text-[#EDF7BD]">{{ totalOpenCapacity.toLocaleString() }} pax</strong>
      </span>
    </div>

    <ErrorNotice v-if="errorMessage" :message="errorMessage" />

    <div
      v-else-if="pending"
      class="flex h-48 items-center justify-center rounded-sm bg-[#082032]/70 text-sm text-[#4E8D9C]"
    >
      Loading evacuation centers...
    </div>

    <div
      v-else-if="centers.length === 0"
      class="flex h-48 flex-col items-center justify-center gap-3 rounded-sm bg-[#082032]/60 text-sm text-[#4E8D9C]"
    >
      <span>No evacuation centers yet.</span>
      <button
        v-if="!showCreateForm"
        type="button"
        class="rounded-sm bg-[#EDF7BD] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#041926] transition hover:bg-white"
        @click="showCreateForm = true"
      >
        + Add first center
      </button>
    </div>

    <div v-else class="space-y-10">
      <section v-if="statusFilter !== 'closed' && openCenters.length > 0" class="space-y-4">
        <div class="flex items-center gap-2.5">
          <span class="h-2 w-2 rounded-full bg-[#85C79A]"></span>
          <h2 class="text-xs font-extrabold uppercase tracking-widest text-[#85C79A]">
            Open Shelters ({{ openCenters.length }})
          </h2>
          <span class="text-xs text-white/45">
            Currently accepting evacuees
          </span>
        </div>

        <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <article
            v-for="center in openCenters"
            :key="center.id"
            class="flex flex-col justify-between gap-4 rounded-sm bg-[#082032]/90 p-5 ring-1 ring-white/10 transition hover:ring-[#85C79A]/40"
          >
            <div class="space-y-3">
              <div class="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                <h3 class="text-base font-extrabold leading-snug text-white">
                  {{ center.name }}
                </h3>
                <span class="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-[#85C79A]/30 bg-[#85C79A]/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#85C79A]">
                  <span class="h-1.5 w-1.5 rounded-full bg-[#85C79A]"></span>
                  Open
                </span>
              </div>

              <div class="space-y-1.5 text-sm text-white/80">
                <p>{{ center.address || 'No address provided' }}</p>
                <p class="text-xs text-[#4E8D9C]">
                  Capacity: <strong class="text-white">{{ center.capacity != null ? center.capacity.toLocaleString() : 'Not specified' }}</strong>
                  · Contact: <strong class="text-white">{{ center.contact_person || 'Not provided' }}</strong>
                  <span v-if="center.contact_number"> ({{ center.contact_number }})</span>
                </p>
                <p v-if="center.latitude !== null && center.longitude !== null" class="text-xs tabular-nums text-[#4E8D9C]">
                  Coordinates: {{ center.latitude }}, {{ center.longitude }}
                </p>
                <p v-if="center.notes" class="pt-1 text-xs leading-relaxed text-white/70">
                  {{ center.notes }}
                </p>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
              <label :for="`toggle-center-${center.id}`" class="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#85C79A]">
                <input
                  :id="`toggle-center-${center.id}`"
                  type="checkbox"
                  role="switch"
                  :checked="center.is_open"
                  :disabled="busy"
                  class="h-4 w-4 accent-[#85C79A]"
                  @change="toggleCenter(center, $event)"
                >
                Open to evacuees
              </label>

              <div class="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  :disabled="busy"
                  class="rounded-sm bg-[#041926] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white/85 ring-1 ring-white/15 transition hover:text-[#EDF7BD] hover:ring-[#EDF7BD]/50 disabled:opacity-40"
                  @click="editCenter(center)"
                >
                  Edit
                </button>
                <button
                  type="button"
                  :disabled="busy"
                  class="rounded-sm border border-red-400/30 bg-red-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-red-300 transition hover:bg-red-500/25 disabled:opacity-40"
                  @click="deleteCenter(center)"
                >
                  Delete
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section v-if="statusFilter !== 'open' && closedCenters.length > 0" class="space-y-4">
        <div class="flex items-center gap-2.5">
          <span class="h-2 w-2 rounded-full bg-[#EDF7BD]"></span>
          <h2 class="text-xs font-extrabold uppercase tracking-widest text-[#EDF7BD]">
            Closed / Standby ({{ closedCenters.length }})
          </h2>
          <span class="text-xs text-white/45">
            Currently unavailable to evacuees
          </span>
        </div>

        <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <article
            v-for="center in closedCenters"
            :key="center.id"
            class="flex flex-col justify-between gap-4 rounded-sm border border-dashed border-white/20 bg-[#082032]/55 p-5 transition hover:border-white/35"
          >
            <div class="space-y-3">
              <div class="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                <h3 class="text-base font-extrabold leading-snug text-white/90">
                  {{ center.name }}
                </h3>
                <span class="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-red-400/30 bg-red-500/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-red-300">
                  Closed
                </span>
              </div>

              <div class="space-y-1.5 text-sm text-white/70">
                <p>{{ center.address || 'No address provided' }}</p>
                <p class="text-xs text-[#4E8D9C]">
                  Capacity: <strong class="text-white/85">{{ center.capacity != null ? center.capacity.toLocaleString() : 'Not specified' }}</strong>
                  · Contact: <strong class="text-white/85">{{ center.contact_person || 'Not provided' }}</strong>
                  <span v-if="center.contact_number"> ({{ center.contact_number }})</span>
                </p>
                <p v-if="center.latitude !== null && center.longitude !== null" class="text-xs tabular-nums text-[#4E8D9C]">
                  Coordinates: {{ center.latitude }}, {{ center.longitude }}
                </p>
                <p v-if="center.notes" class="pt-1 text-xs leading-relaxed text-white/60">
                  {{ center.notes }}
                </p>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
              <label :for="`toggle-center-${center.id}`" class="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-white/65">
                <input
                  :id="`toggle-center-${center.id}`"
                  type="checkbox"
                  role="switch"
                  :checked="center.is_open"
                  :disabled="busy"
                  class="h-4 w-4 accent-[#85C79A]"
                  @change="toggleCenter(center, $event)"
                >
                Closed to evacuees
              </label>

              <div class="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  :disabled="busy"
                  class="rounded-sm bg-[#041926] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white/85 ring-1 ring-white/15 transition hover:text-[#EDF7BD] hover:ring-[#EDF7BD]/50 disabled:opacity-40"
                  @click="editCenter(center)"
                >
                  Edit
                </button>
                <button
                  type="button"
                  :disabled="busy"
                  class="rounded-sm border border-red-400/30 bg-red-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-red-300 transition hover:bg-red-500/25 disabled:opacity-40"
                  @click="deleteCenter(center)"
                >
                  Delete
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      <div
        v-if="(statusFilter === 'open' && openCenters.length === 0) || (statusFilter === 'closed' && closedCenters.length === 0)"
        class="flex h-40 items-center justify-center rounded-sm bg-[#082032]/60 text-sm text-[#4E8D9C]"
      >
        No {{ statusFilter }} evacuation centers.
      </div>
    </div>
  </div>
</template>