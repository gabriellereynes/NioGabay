<script setup lang="ts">
import Swal from 'sweetalert2'
import type {
  EmergencyContact,
  EmergencyContactInput
} from '~~/shared/types/api'

type ContactForm = {
  name: string
  category: string
  number: string
  sort_order: number | ''
  is_active: boolean
}

definePageMeta({
  layout: 'system-admin',
  middleware: 'admin',
  allowedRoles: ['admin']
})

useHead({
  title: 'Emergency Contacts | NioGabay'
})

const {
  contacts,
  pending,
  busy,
  errorMessage,
  create,
  update,
  remove
} = useEmergencyContactsAdmin()

const showCreateForm = ref(false)
const statusFilter = ref<'all' | 'active' | 'inactive'>('all')

const activeContacts = computed(() => contacts.value.filter(c => c.is_active))
const inactiveContacts = computed(() => contacts.value.filter(c => !c.is_active))

const emptyForm = (): ContactForm => ({
  name: '',
  category: '',
  number: '',
  sort_order: 0,
  is_active: true
})

const form = reactive<ContactForm>(emptyForm())
const mutationError = ref('')
const sortOrderTouched = ref(false)
const nextSortOrder = computed(() => {
  const highestSortOrder = contacts.value.reduce(
    (highest, contact) => Math.max(highest, contact.sort_order),
    -1
  )
  return Math.min(highestSortOrder + 1, 10_000)
})

watch(contacts, () => {
  if (!sortOrderTouched.value) form.sort_order = nextSortOrder.value
}, { immediate: true })

const markSortOrderEdited = () => {
  sortOrderTouched.value = true
}

const requestErrorMessage = (error: unknown, fallback: string) => {
  const typedError = error as {
    status?: number
    statusCode?: number
    data?: { statusMessage?: string }
    statusMessage?: string
    message?: string
  }
  if (typedError.statusCode === 403 || typedError.status === 403) {
    return "You don't have access to emergency contact management."
  }
  return typedError.data?.statusMessage
    ?? typedError.statusMessage
    ?? typedError.message
    ?? fallback
}

const validateForm = (values: ContactForm): string | null => {
  const nameLength = values.name.trim().length
  if (nameLength < 1 || nameLength > 100) return 'name must be 1 to 100 characters'
  if (values.category.length > 50) return 'category must be at most 50 characters'
  const numberLength = values.number.trim().length
  if (numberLength < 1 || numberLength > 40) return 'number must be 1 to 40 characters'

  if (values.sort_order !== ''
    && (!Number.isInteger(values.sort_order) || values.sort_order < 0 || values.sort_order > 10_000)) {
    return 'sort_order must be a whole number from 0 to 10000'
  }

  return null
}

const getPayload = (values: ContactForm): EmergencyContactInput => ({
  name: values.name.trim(),
  category: values.category.trim() || null,
  number: values.number,
  sort_order: values.sort_order === '' ? 0 : values.sort_order,
  is_active: values.is_active
})

const escapeHtml = (value: string | number | null) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;')

const submit = async () => {
  mutationError.value = validateForm(form) ?? ''
  if (mutationError.value) return

  try {
    await create(getPayload(form))
    sortOrderTouched.value = false
    Object.assign(form, emptyForm())
    form.sort_order = nextSortOrder.value
    showCreateForm.value = false
  } catch (error) {
    mutationError.value = requestErrorMessage(error, 'Unable to save the emergency contact.')
  }
}

const editContact = async (contact: EmergencyContact) => {
  mutationError.value = ''
  const result = await Swal.fire<EmergencyContactInput>({
    title: 'Edit emergency contact',
    background: '#082032',
    color: '#ffffff',
    html: `
      <div class="swal-center-form">
        <label for="edit-contact-name">Name *
          <input id="edit-contact-name" class="swal2-input" maxlength="100" required value="${escapeHtml(contact.name)}">
        </label>
        <label for="edit-contact-category">Category
          <input id="edit-contact-category" class="swal2-input" maxlength="50" value="${escapeHtml(contact.category)}">
        </label>
        <label for="edit-contact-number">Number *
          <input id="edit-contact-number" class="swal2-input" type="text" maxlength="40" required value="${escapeHtml(contact.number)}">
        </label>
        <label for="edit-contact-sort-order">Sort order
          <input id="edit-contact-sort-order" class="swal2-input" type="number" min="0" max="10000" step="1" value="${contact.sort_order}">
        </label>
        <label for="edit-contact-is-active" class="publish-field center-open-toggle">
          <input id="edit-contact-is-active" type="checkbox" ${contact.is_active ? 'checked' : ''}>
          Active and visible to residents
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

      const name = popup.querySelector<HTMLInputElement>('#edit-contact-name')
      const category = popup.querySelector<HTMLInputElement>('#edit-contact-category')
      const number = popup.querySelector<HTMLInputElement>('#edit-contact-number')
      const sortOrder = popup.querySelector<HTMLInputElement>('#edit-contact-sort-order')
      const isActive = popup.querySelector<HTMLInputElement>('#edit-contact-is-active')

      if (!name || !category || !number || !sortOrder || !isActive) {
        Swal.showValidationMessage('Could not read the form. Please close and reopen the editor.')
        return false
      }

      const values: ContactForm = {
        name: name.value,
        category: category.value,
        number: number.value,
        sort_order: sortOrder.value.trim() ? Number(sortOrder.value) : '',
        is_active: isActive.checked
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
    await update(contact.id, result.value)
  } catch (error) {
    mutationError.value = requestErrorMessage(error, 'Unable to update the emergency contact.')
  }
}

const toggleContact = async (contact: EmergencyContact, event: Event) => {
  if (!(event.target instanceof HTMLInputElement)) return

  const toggle = event.target
  mutationError.value = ''
  try {
    await update(contact.id, { is_active: toggle.checked })
  } catch (error) {
    toggle.checked = contact.is_active
    mutationError.value = requestErrorMessage(error, 'Unable to update contact visibility.')
  }
}

const deleteContact = async (contact: EmergencyContact) => {
  mutationError.value = ''
  const confirmation = await Swal.fire({
    title: 'Are you sure?',
    text: `Permanently remove "${contact.name}"? To hide it from residents, mark it inactive instead.`,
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
    await remove(contact.id)
  } catch (error) {
    mutationError.value = requestErrorMessage(error, 'Unable to delete the emergency contact.')
  }
}
</script>

<template>
  <div class="space-y-8">
    <div class="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div>
        <p class="text-xs font-bold uppercase tracking-widest text-[#85C79A]">
          Barangay Niog 1 • Response Directory
        </p>
        <h1 class="mt-1.5 text-3xl font-extrabold tracking-tight text-white">
          Emergency Contacts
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
          {{ showCreateForm ? 'Close Form' : '+ Add Contact' }}
        </button>
      </div>
    </div>

    <ErrorNotice v-if="mutationError" :message="mutationError" />

    <section
      v-if="showCreateForm"
      class="rounded-sm bg-[#082032] p-6 ring-1 ring-[#85C79A]/30"
    >
      <div class="mb-5 flex items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <span class="text-xs font-bold uppercase tracking-widest text-[#85C79A]">
            New Contact
          </span>
          <h2 class="mt-0.5 text-lg font-extrabold text-white">
            Add an emergency contact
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
            <label for="contact-form-name" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
              Name *
            </label>
            <input
              id="contact-form-name"
              v-model="form.name"
              required
              maxlength="100"
              placeholder="e.g., Barangay Niog 1 Hall"
              class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white placeholder-white/30 transition focus:border-[#85C79A] focus:outline-none"
            >
          </div>

          <div class="md:col-span-6">
            <label for="contact-form-category" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
              Category
            </label>
            <input
              id="contact-form-category"
              v-model="form.category"
              maxlength="50"
              placeholder="Barangay, BDRRMO, Police, Fire, Medical..."
              class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white placeholder-white/30 transition focus:border-[#85C79A] focus:outline-none"
            >
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label for="contact-form-number" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
              Number *
            </label>
            <input
              id="contact-form-number"
              v-model="form.number"
              type="text"
              required
              maxlength="40"
              autocomplete="tel"
              placeholder="e.g., (046) 417-1234 / 0917-123-4567"
              class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white placeholder-white/30 transition focus:border-[#85C79A] focus:outline-none"
            >
          </div>

          <div>
            <label for="contact-form-sort-order" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
              Sort order
            </label>
            <input
              id="contact-form-sort-order"
              v-model.number="form.sort_order"
              type="number"
              min="0"
              max="10000"
              step="1"
              class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm tabular-nums text-white transition focus:border-[#85C79A] focus:outline-none"
              @input="markSortOrderEdited"
            >
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
          <label for="contact-form-is-active" class="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-white">
            <input
              id="contact-form-is-active"
              v-model="form.is_active"
              type="checkbox"
              class="h-4 w-4 accent-[#85C79A]"
            >
            Active and visible to residents
          </label>

          <button
            type="submit"
            :disabled="busy"
            class="cursor-pointer rounded-sm bg-[#EDF7BD] px-5 py-2 text-xs font-extrabold uppercase tracking-wider text-[#041926] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {{ busy ? 'Saving...' : 'Create contact' }}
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
          All ({{ contacts.length }})
        </button>
        <button
          type="button"
          class="rounded-sm px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition"
          :class="statusFilter === 'active' ? 'bg-[#85C79A] text-[#041926]' : 'text-white/65 hover:text-white'"
          @click="statusFilter = 'active'"
        >
          Active ({{ activeContacts.length }})
        </button>
        <button
          type="button"
          class="rounded-sm px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition"
          :class="statusFilter === 'inactive' ? 'bg-[#EDF7BD] text-[#041926]' : 'text-white/65 hover:text-white'"
          @click="statusFilter = 'inactive'"
        >
          Inactive ({{ inactiveContacts.length }})
        </button>
      </div>

      <span class="text-xs font-semibold text-[#4E8D9C]">
        Visible on Public Directory: <strong class="text-[#EDF7BD]">{{ activeContacts.length }}</strong>
      </span>
    </div>

    <ErrorNotice v-if="errorMessage" :message="errorMessage" />

    <div
      v-else-if="pending"
      class="flex h-48 items-center justify-center rounded-sm bg-[#082032]/70 text-sm text-[#4E8D9C]"
    >
      Loading emergency contacts...
    </div>

    <div
      v-else-if="contacts.length === 0"
      class="flex h-48 flex-col items-center justify-center gap-3 rounded-sm bg-[#082032]/60 text-sm text-[#4E8D9C]"
    >
      <span>No emergency contacts yet.</span>
      <button
        v-if="!showCreateForm"
        type="button"
        class="rounded-sm bg-[#EDF7BD] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#041926] transition hover:bg-white"
        @click="showCreateForm = true"
      >
        + Add first contact
      </button>
    </div>

    <div v-else class="space-y-10">
      <section v-if="statusFilter !== 'inactive' && activeContacts.length > 0" class="space-y-4">
        <div class="flex items-center gap-2.5">
          <span class="h-2 w-2 rounded-full bg-[#85C79A]"></span>
          <h2 class="text-xs font-extrabold uppercase tracking-widest text-[#85C79A]">
            Active Contacts ({{ activeContacts.length }})
          </h2>
          <span class="text-xs text-white/45">
            Visible on public emergency contacts page
          </span>
        </div>

        <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <article
            v-for="contact in activeContacts"
            :key="contact.id"
            class="flex flex-col justify-between gap-4 rounded-sm bg-[#082032]/90 p-5 ring-1 ring-white/10 transition hover:ring-[#85C79A]/40"
          >
            <div class="space-y-3">
              <div class="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div class="min-w-0">
                  <h3 class="text-base font-extrabold leading-snug text-white">
                    {{ contact.name }}
                  </h3>
                  <span class="mt-1 inline-block text-[11px] font-bold uppercase tracking-wider text-[#4E8D9C]">
                    {{ contact.category || 'No category' }} · Sort #{{ contact.sort_order }}
                  </span>
                </div>

                <span class="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-[#85C79A]/30 bg-[#85C79A]/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#85C79A]">
                  <span class="h-1.5 w-1.5 rounded-full bg-[#85C79A]"></span>
                  Active
                </span>
              </div>

              <p class="text-base font-bold tabular-nums text-[#EDF7BD]">
                {{ contact.number }}
              </p>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
              <label :for="`toggle-contact-${contact.id}`" class="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#85C79A]">
                <input
                  :id="`toggle-contact-${contact.id}`"
                  type="checkbox"
                  role="switch"
                  :checked="contact.is_active"
                  :disabled="busy"
                  class="h-4 w-4 accent-[#85C79A]"
                  @change="toggleContact(contact, $event)"
                >
                Visible to residents
              </label>

              <div class="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  :disabled="busy"
                  class="rounded-sm bg-[#041926] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white/85 ring-1 ring-white/15 transition hover:text-[#EDF7BD] hover:ring-[#EDF7BD]/50 disabled:opacity-40"
                  @click="editContact(contact)"
                >
                  Edit
                </button>
                <button
                  type="button"
                  :disabled="busy"
                  class="rounded-sm border border-red-400/30 bg-red-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-red-300 transition hover:bg-red-500/25 disabled:opacity-40"
                  @click="deleteContact(contact)"
                >
                  Delete
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section v-if="statusFilter !== 'active' && inactiveContacts.length > 0" class="space-y-4">
        <div class="flex items-center gap-2.5">
          <span class="h-2 w-2 rounded-full bg-[#EDF7BD]"></span>
          <h2 class="text-xs font-extrabold uppercase tracking-widest text-[#EDF7BD]">
            Inactive Contacts ({{ inactiveContacts.length }})
          </h2>
          <span class="text-xs text-white/45">
            Hidden from residents
          </span>
        </div>

        <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <article
            v-for="contact in inactiveContacts"
            :key="contact.id"
            class="flex flex-col justify-between gap-4 rounded-sm border border-dashed border-white/20 bg-[#082032]/55 p-5 transition hover:border-white/35"
          >
            <div class="space-y-3">
              <div class="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div class="min-w-0">
                  <h3 class="text-base font-extrabold leading-snug text-white/90">
                    {{ contact.name }}
                  </h3>
                  <span class="mt-1 inline-block text-[11px] font-bold uppercase tracking-wider text-[#4E8D9C]">
                    {{ contact.category || 'No category' }} · Sort #{{ contact.sort_order }}
                  </span>
                </div>

                <span class="inline-flex shrink-0 items-center rounded-sm border border-white/20 bg-white/5 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white/65">
                  Inactive
                </span>
              </div>

              <p class="text-base font-bold tabular-nums text-white/70">
                {{ contact.number }}
              </p>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
              <label :for="`toggle-contact-${contact.id}`" class="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-white/65">
                <input
                  :id="`toggle-contact-${contact.id}`"
                  type="checkbox"
                  role="switch"
                  :checked="contact.is_active"
                  :disabled="busy"
                  class="h-4 w-4 accent-[#85C79A]"
                  @change="toggleContact(contact, $event)"
                >
                Hidden from residents
              </label>

              <div class="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  :disabled="busy"
                  class="rounded-sm bg-[#041926] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white/85 ring-1 ring-white/15 transition hover:text-[#EDF7BD] hover:ring-[#EDF7BD]/50 disabled:opacity-40"
                  @click="editContact(contact)"
                >
                  Edit
                </button>
                <button
                  type="button"
                  :disabled="busy"
                  class="rounded-sm border border-red-400/30 bg-red-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-red-300 transition hover:bg-red-500/25 disabled:opacity-40"
                  @click="deleteContact(contact)"
                >
                  Delete
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      <div
        v-if="(statusFilter === 'active' && activeContacts.length === 0) || (statusFilter === 'inactive' && inactiveContacts.length === 0)"
        class="flex h-40 items-center justify-center rounded-sm bg-[#082032]/60 text-sm text-[#4E8D9C]"
      >
        No {{ statusFilter }} emergency contacts.
      </div>
    </div>
  </div>
</template>