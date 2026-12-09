<script setup lang="ts">
import Swal from 'sweetalert2'
import type { Role, UserPatch, UserRecord } from '~~/shared/types/api'

definePageMeta({ layout: 'system-admin', middleware: 'admin', allowedRoles: ['admin'] })

useHead({
  title: 'Users | NioGabay'
})

const { items, pending, busy, errorMessage, statusCode, isMe, create, update, formatManila } = useUsersAdmin()

const showCreateModal = ref(false)
const searchQuery = ref('')
const rosterFilter = ref<'all' | 'admin' | 'staff' | 'deactivated'>('all')

const adminCount = computed(() => items.value.filter(p => p.role === 'admin').length)
const staffCount = computed(() => items.value.filter(p => p.role === 'staff').length)
const activeCount = computed(() => items.value.filter(p => p.is_active).length)

const filteredUsers = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()

  return items.value.filter(person => {
    if (rosterFilter.value === 'admin' && person.role !== 'admin') return false
    if (rosterFilter.value === 'staff' && person.role !== 'staff') return false
    if (rosterFilter.value === 'deactivated' && person.is_active) return false

    if (!q) return true
    return (
      person.full_name.toLowerCase().includes(q) ||
      person.email.toLowerCase().includes(q) ||
      (person.position_title?.toLowerCase().includes(q) ?? false)
    )
  })
})

const form = reactive({
  email: '',
  password: '',
  full_name: '',
  position_title: '',
  role: 'staff' as Role
})
const mutationError = ref('')
const successMessage = ref('')

const requestErrorMessage = (error: unknown, fallback: string) => {
  const typedError = error as {
    data?: { statusMessage?: string }
    statusMessage?: string
    message?: string
  }
  return typedError.data?.statusMessage
    ?? typedError.statusMessage
    ?? typedError.message
    ?? fallback
}

const submit = async () => {
  mutationError.value = ''
  successMessage.value = ''
  const name = form.full_name.trim()
  const position = form.position_title.trim()
  if (!name || name.length > 100) {
    mutationError.value = 'full_name must be 1 to 100 characters'
    return
  }
  if (position.length > 100) {
    mutationError.value = 'position_title must be 100 characters or fewer'
    return
  }
  if (form.password.length < 8 || form.password.length > 72) {
    mutationError.value = 'password must be 8 to 72 characters'
    return
  }

  try {
    await create({
      email: form.email.trim(),
      password: form.password,
      full_name: name,
      position_title: position || null,
      role: form.role
    })
    successMessage.value = `Account created for ${name}. Give them the password privately.`
    Object.assign(form, { email: '', password: '', full_name: '', position_title: '', role: 'staff' })
    showCreateModal.value = false
  } catch (error) {
    mutationError.value = requestErrorMessage(error, 'Unable to create the account.')
    form.password = ''
  }
}

const escapeHtml = (value: string | number | null | undefined) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;')

const editUser = async (person: UserRecord) => {
  mutationError.value = ''
  successMessage.value = ''
  const self = isMe(person.id)
  const result = await Swal.fire({
    title: 'Edit account',
    background: '#082032',
    color: '#ffffff',
    html: `
      <div class="swal-form">
        <label for="user-name">Full name
          <input id="user-name" class="swal2-input" maxlength="100" value="${escapeHtml(person.full_name)}">
        </label>
        <label for="user-position">Position (leave empty to clear)
          <input id="user-position" class="swal2-input" maxlength="100" value="${escapeHtml(person.position_title)}">
        </label>
        <label for="user-role">Role
          <select id="user-role" class="swal2-input" ${self ? 'disabled' : ''}>
            <option value="staff" ${person.role === 'staff' ? 'selected' : ''}>Staff</option>
            <option value="admin" ${person.role === 'admin' ? 'selected' : ''}>Admin</option>
          </select>
        </label>
        ${self ? '<small>You cannot change your own role.</small>' : ''}
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: 'Save changes',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#4E8D9C',
    cancelButtonColor: '#1e3a52',
    preConfirm: () => {
      const full_name = (document.getElementById('user-name') as HTMLInputElement).value.trim()
      const position_title = (document.getElementById('user-position') as HTMLInputElement).value.trim()
      const role = (document.getElementById('user-role') as HTMLSelectElement).value as Role
      if (!full_name || full_name.length > 100) {
        Swal.showValidationMessage('full_name must be 1 to 100 characters')
        return false
      }
      if (position_title.length > 100) {
        Swal.showValidationMessage('position_title must be 100 characters or fewer')
        return false
      }
      return { full_name, position_title, role }
    }
  })

  if (!result.isConfirmed || !result.value) return

  const values = result.value as { full_name: string; position_title: string; role: Role }
  const patch: UserPatch = {}
  if (values.full_name !== person.full_name) patch.full_name = values.full_name
  if ((values.position_title || null) !== person.position_title) patch.position_title = values.position_title || null
  if (!self && values.role !== person.role) patch.role = values.role
  if (Object.keys(patch).length === 0) return

  try {
    await update(person.id, patch)
  } catch (error) {
    mutationError.value = requestErrorMessage(error, 'Unable to update the account.')
  }
}

const toggleActive = async (person: UserRecord) => {
  mutationError.value = ''
  successMessage.value = ''
  if (person.is_active) {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: `Deactivate ${person.full_name}? They are locked out right away, even if logged in. You can reactivate them later.`,
      icon: 'warning',
      background: '#082032',
      color: '#ffffff',
      showCancelButton: true,
      confirmButtonText: 'Yes, deactivate',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#1e3a52'
    })
    if (!result.isConfirmed) return
  }

  try {
    await update(person.id, { is_active: !person.is_active })
  } catch (error) {
    mutationError.value = requestErrorMessage(error, 'Unable to update the account.')
  }
}
</script>

<template>
  <div class="space-y-8">
    <div class="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div>
        <p class="text-xs font-bold uppercase tracking-widest text-[#85C79A]">
          Barangay Niog 1 • Access Control
        </p>
        <h1 class="mt-1.5 text-3xl font-extrabold tracking-tight text-white">
          Users & Staff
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
          class="cursor-pointer rounded-sm bg-[#EDF7BD] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#041926] transition hover:bg-white"
          @click="showCreateModal = true"
        >
          + Create Account
        </button>
      </div>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-6 border-y border-white/10 py-3.5 text-xs">
      <div class="flex flex-wrap items-center gap-x-6 gap-y-2">
        <span class="text-white/60">
          <strong class="mr-1.5 text-base font-black tabular-nums text-white">{{ items.length }}</strong>
          Total
        </span>
        <span class="text-[#85C79A]">
          <strong class="mr-1.5 text-base font-black tabular-nums">{{ activeCount }}</strong>
          Active
        </span>
        <span class="text-[#EDF7BD]">
          <strong class="mr-1.5 text-base font-black tabular-nums">{{ adminCount }}</strong>
          Admins
        </span>
        <span class="text-[#4E8D9C]">
          <strong class="mr-1.5 text-base font-black tabular-nums text-white">{{ staffCount }}</strong>
          Staff
        </span>
      </div>

      <span class="text-[11px] font-semibold uppercase tracking-wider text-[#4E8D9C]">
        Showing {{ filteredUsers.length }} of {{ items.length }}
      </span>
    </div>

    <ErrorNotice v-if="mutationError && !showCreateModal" :message="mutationError" />
    <ErrorNotice v-else-if="statusCode === 403" message="Only an admin can manage accounts." />

    <div
      v-if="successMessage"
      role="status"
      class="border-l-2 border-[#85C79A] bg-[#082032]/70 px-4 py-3 text-sm font-semibold text-[#85C79A]"
    >
      {{ successMessage }}
    </div>

    <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          v-for="tab in ([
            { id: 'all', label: 'All' },
            { id: 'admin', label: 'Admins' },
            { id: 'staff', label: 'Staff' },
            { id: 'deactivated', label: 'Deactivated' }
          ] as const)"
          :key="tab.id"
          type="button"
          class="rounded-sm px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition"
          :class="rosterFilter === tab.id
            ? 'bg-[#EDF7BD] text-[#041926]'
            : 'text-white/60 hover:bg-white/5 hover:text-white'"
          @click="rosterFilter = tab.id"
        >
          {{ tab.label }}
        </button>
      </div>

      <div class="relative w-full sm:w-72">
        <label for="users-roster-search" class="sr-only">Search accounts</label>
        <input
          id="users-roster-search"
          v-model="searchQuery"
          type="search"
          placeholder="Search name, email, or position..."
          class="w-full border-b border-[#4E8D9C]/50 bg-transparent px-1 py-2 text-sm text-white placeholder-white/35 transition focus:border-[#85C79A] focus:outline-none"
        >
      </div>
    </div>

    <ErrorNotice v-if="errorMessage" :message="errorMessage" />

    <div
      v-else-if="pending && items.length === 0"
      class="py-16 text-center text-sm text-[#4E8D9C]"
    >
      Loading accounts...
    </div>

    <div
      v-else-if="filteredUsers.length === 0"
      class="flex flex-col items-center justify-center gap-3 py-16 text-sm text-[#4E8D9C]"
    >
      <span>{{ items.length === 0 ? 'No accounts yet.' : 'No matching accounts found.' }}</span>
      <button
        v-if="items.length > 0"
        type="button"
        class="text-xs font-bold uppercase tracking-wider text-[#EDF7BD] underline underline-offset-4 hover:text-white"
        @click="rosterFilter = 'all'; searchQuery = ''"
      >
        Reset Filters
      </button>
    </div>

    <div v-else>
      <div class="hidden overflow-x-auto md:block">
        <table class="w-full border-collapse text-left text-sm">
          <thead>
            <tr class="border-b border-white/15 text-[11px] font-bold uppercase tracking-widest text-[#4E8D9C]">
              <th class="py-3 pr-4">Account</th>
              <th class="px-4 py-3">Position</th>
              <th class="px-4 py-3">Role</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3">Added</th>
              <th class="py-3 pl-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-white/10">
            <tr
              v-for="person in filteredUsers"
              :key="person.id"
              class="group transition hover:bg-[#082032]/70"
              :class="{ 'opacity-55': !person.is_active }"
            >
              <td class="py-4 pr-4">
                <div class="min-w-0">
                  <p class="font-bold text-white">
                    {{ person.full_name }}
                    <span
                      v-if="isMe(person.id)"
                      class="ml-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#EDF7BD]"
                    >
                      (You)
                    </span>
                  </p>
                  <p class="truncate text-xs text-[#4E8D9C]">{{ person.email }}</p>
                </div>
              </td>
              <td class="px-4 py-4 text-xs text-white/75">
                {{ person.position_title || '—' }}
              </td>
              <td class="px-4 py-4">
                <span
                  class="text-xs font-extrabold uppercase tracking-wider"
                  :class="person.role === 'admin' ? 'text-[#EDF7BD]' : 'text-[#4E8D9C]'"
                >
                  {{ person.role === 'admin' ? 'Admin' : 'Staff' }}
                </span>
              </td>
              <td class="px-4 py-4">
                <span
                  class="inline-flex items-center gap-1.5 text-xs font-semibold"
                  :class="person.is_active ? 'text-[#85C79A]' : 'text-red-300'"
                >
                  <span
                    class="h-1.5 w-1.5 rounded-full"
                    :class="person.is_active ? 'bg-[#85C79A]' : 'bg-red-400'"
                  ></span>
                  {{ person.is_active ? 'Active' : 'Deactivated' }}
                </span>
              </td>
              <td class="px-4 py-4 text-xs tabular-nums text-white/50">
                {{ formatManila(person.created_at) || 'Date unavailable' }}
              </td>
              <td class="py-4 pl-4 text-right">
                <div class="inline-flex items-center gap-4 text-xs font-bold uppercase tracking-wider">
                  <button
                    type="button"
                    :disabled="busy"
                    class="text-white/75 transition hover:text-[#EDF7BD] disabled:opacity-40"
                    @click="editUser(person)"
                  >
                    Edit
                  </button>
                  <button
                    v-if="!isMe(person.id)"
                    type="button"
                    :disabled="busy"
                    class="transition disabled:opacity-40"
                    :class="person.is_active
                      ? 'text-red-300/85 hover:text-red-300'
                      : 'text-[#85C79A] hover:text-white'"
                    @click="toggleActive(person)"
                  >
                    {{ person.is_active ? 'Deactivate' : 'Reactivate' }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="divide-y divide-white/10 border-t border-white/10 md:hidden">
        <div
          v-for="person in filteredUsers"
          :key="person.id"
          class="space-y-2.5 py-4"
          :class="{ 'opacity-55': !person.is_active }"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="font-bold text-white">
                {{ person.full_name }}
                <span v-if="isMe(person.id)" class="ml-1 text-[10px] font-extrabold uppercase tracking-wider text-[#EDF7BD]">
                  (You)
                </span>
              </p>
              <p class="truncate text-xs text-[#4E8D9C]">{{ person.email }}</p>
              <p v-if="person.position_title" class="mt-0.5 text-xs text-white/70">{{ person.position_title }}</p>
            </div>

            <span
              class="shrink-0 text-xs font-extrabold uppercase tracking-wider"
              :class="person.role === 'admin' ? 'text-[#EDF7BD]' : 'text-[#4E8D9C]'"
            >
              {{ person.role === 'admin' ? 'Admin' : 'Staff' }}
            </span>
          </div>

          <div class="flex items-center justify-between gap-3 pt-1">
            <span
              class="inline-flex items-center gap-1.5 text-xs font-semibold"
              :class="person.is_active ? 'text-[#85C79A]' : 'text-red-300'"
            >
              <span class="h-1.5 w-1.5 rounded-full" :class="person.is_active ? 'bg-[#85C79A]' : 'bg-red-400'"></span>
              {{ person.is_active ? 'Active' : 'Deactivated' }}
            </span>

            <div class="flex items-center gap-4 text-xs font-bold uppercase tracking-wider">
              <button
                type="button"
                :disabled="busy"
                class="text-white/80 hover:text-[#EDF7BD]"
                @click="editUser(person)"
              >
                Edit
              </button>
              <button
                v-if="!isMe(person.id)"
                type="button"
                :disabled="busy"
                :class="person.is_active ? 'text-red-300' : 'text-[#85C79A]'"
                @click="toggleActive(person)"
              >
                {{ person.is_active ? 'Deactivate' : 'Reactivate' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="showCreateModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-user-modal-title"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      @click.self="showCreateModal = false"
    >
      <div class="w-full max-w-lg rounded-sm bg-[#082032] p-6 ring-1 ring-[#85C79A]/35">
        <div class="mb-5 flex items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <span class="text-xs font-bold uppercase tracking-widest text-[#85C79A]">New Account</span>
            <h2 id="create-user-modal-title" class="mt-0.5 text-lg font-extrabold text-white">
              Create staff or admin account
            </h2>
          </div>

          <button
            type="button"
            class="text-xs font-bold uppercase tracking-wider text-white/60 transition hover:text-white"
            @click="showCreateModal = false"
          >
            ✕
          </button>
        </div>

        <ErrorNotice v-if="mutationError" :message="mutationError" class="mb-4" />

        <form class="space-y-4" @submit.prevent="submit">
          <div>
            <label for="user-modal-email" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
              Email *
            </label>
            <input
              id="user-modal-email"
              v-model="form.email"
              type="email"
              required
              autocomplete="off"
              class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white focus:border-[#85C79A] focus:outline-none"
            >
          </div>

          <div>
            <label for="user-modal-password" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
              Password *
            </label>
            <input
              id="user-modal-password"
              v-model="form.password"
              type="password"
              required
              minlength="8"
              maxlength="72"
              autocomplete="new-password"
              class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white focus:border-[#85C79A] focus:outline-none"
            >
            <p class="mt-1 text-[11px] text-[#4E8D9C]">
              8 to 72 characters. Give it to the person privately. It is never shown again.
            </p>
          </div>

          <div>
            <div class="mb-1.5 flex items-center justify-between gap-2">
              <label for="user-modal-full-name" class="text-xs font-bold uppercase tracking-wider text-[#85C79A]">
                Full name *
              </label>
              <span class="text-[11px] tabular-nums text-[#4E8D9C]">{{ form.full_name.length }} / 100</span>
            </div>
            <input
              id="user-modal-full-name"
              v-model="form.full_name"
              required
              maxlength="100"
              class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white focus:border-[#85C79A] focus:outline-none"
            >
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label for="user-modal-position" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
                Position (optional)
              </label>
              <input
                id="user-modal-position"
                v-model="form.position_title"
                maxlength="100"
                class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white focus:border-[#85C79A] focus:outline-none"
              >
            </div>

            <div>
              <label for="user-modal-role" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
                Role
              </label>
              <select
                id="user-modal-role"
                v-model="form.role"
                class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white focus:border-[#85C79A] focus:outline-none"
              >
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          <div class="flex justify-end gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              class="rounded-sm border border-white/15 bg-[#041926] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white/80 hover:text-white"
              @click="showCreateModal = false"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="busy"
              class="cursor-pointer rounded-sm bg-[#EDF7BD] px-5 py-2 text-xs font-extrabold uppercase tracking-wider text-[#041926] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {{ busy ? 'Saving...' : 'Create account' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>