<script setup lang="ts">
import Swal from 'sweetalert2'
import type {
  Announcement,
  AnnouncementInput,
  AnnouncementPatch
} from '~~/shared/types/api'

definePageMeta({ layout: 'system-admin', middleware: 'admin', allowedRoles: ['admin'] })

useHead({
  title: 'Announcements | NioGabay'
})

const {
  items,
  total,
  limit,
  offset,
  page,
  totalPages,
  pending,
  busy,
  errorMessage,
  statusCode,
  previousPage,
  nextPage,
  create,
  update,
  remove,
  formatManila
} = useAnnouncementsAdmin()

const showCreateForm = ref(false)
const viewFilter = ref<'all' | 'published' | 'drafts'>('all')

const draftItems = computed(() =>
  items.value.filter(item => item.published_at === null)
)

const publishedItems = computed(() =>
  items.value.filter(item => item.published_at !== null)
)

const form = reactive<Pick<AnnouncementInput, 'title' | 'body' | 'category'>>({
  title: '',
  body: '',
  category: 'general'
})
const mutationError = ref('')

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

const submit = async (publish: boolean) => {
  mutationError.value = ''
  if (!form.title.trim() || form.title.length > 150) {
    mutationError.value = 'title must be 1 to 150 characters'
    return
  }
  if (!form.body.trim() || form.body.length > 5000) {
    mutationError.value = 'body must be 1 to 5000 characters'
    return
  }

  try {
    await create({
      title: form.title,
      body: form.body,
      category: form.category,
      publish
    })
    Object.assign(form, { title: '', body: '', category: 'general' })
    showCreateForm.value = false
  } catch (error) {
    mutationError.value = requestErrorMessage(error, 'Unable to save the announcement.')
  }
}

const escapeHtml = (value: string | number | null | undefined) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;')

const editAnnouncement = async (announcement: Announcement) => {
  mutationError.value = ''
  const published = announcement.published_at !== null
  const result = await Swal.fire({
    title: 'Edit announcement',
    background: '#082032',
    color: '#ffffff',
    html: `
      <div class="swal-form">
        <label for="announcement-title">Title</label>
        <input id="announcement-title" class="swal2-input" maxlength="150" value="${escapeHtml(announcement.title)}">
        <div class="field-counter" id="announcement-title-counter">${announcement.title.length} / 150</div>
        <label for="announcement-category">Category</label>
        <select id="announcement-category" class="swal2-input">
          <option value="flood" ${announcement.category === 'flood' ? 'selected' : ''}>Flood</option>
          <option value="evacuation" ${announcement.category === 'evacuation' ? 'selected' : ''}>Evacuation</option>
          <option value="advisory" ${announcement.category === 'advisory' ? 'selected' : ''}>Advisory</option>
          <option value="general" ${announcement.category === 'general' ? 'selected' : ''}>General</option>
        </select>
        <label for="announcement-body">Message</label>
        <textarea id="announcement-body" class="swal2-textarea" maxlength="5000" rows="8">${escapeHtml(announcement.body)}</textarea>
        <div class="field-counter" id="announcement-body-counter">${announcement.body.length} / 5000</div>
        <label for="announcement-publish" class="publish-field">
          <input id="announcement-publish" type="checkbox" ${published ? 'checked' : ''}>
          Publish this announcement
        </label>
      </div>
    `,
    didOpen: () => {
      const titleInput = document.getElementById('announcement-title') as HTMLInputElement
      const bodyInput = document.getElementById('announcement-body') as HTMLTextAreaElement
      titleInput.addEventListener('input', () => {
        const counter = document.getElementById('announcement-title-counter')
        if (counter) counter.textContent = `${titleInput.value.length} / 150`
      })
      bodyInput.addEventListener('input', () => {
        const counter = document.getElementById('announcement-body-counter')
        if (counter) counter.textContent = `${bodyInput.value.length} / 5000`
      })
    },
    showCancelButton: true,
    confirmButtonText: 'Save changes',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#4E8D9C',
    cancelButtonColor: '#1e3a52',
    preConfirm: () => {
      const title = (document.getElementById('announcement-title') as HTMLInputElement).value.trim()
      const body = (document.getElementById('announcement-body') as HTMLTextAreaElement).value.trim()
      const category = (document.getElementById('announcement-category') as HTMLSelectElement).value
      const publish = (document.getElementById('announcement-publish') as HTMLInputElement).checked
      if (!title || title.length > 150) {
        Swal.showValidationMessage('title must be 1 to 150 characters')
        return false
      }
      if (!body || body.length > 5000) {
        Swal.showValidationMessage('body must be 1 to 5000 characters')
        return false
      }
      return { title, body, category, publish }
    }
  })

  if (!result.isConfirmed || !result.value) return

  const values = result.value as { title: string; body: string; category: Announcement['category']; publish: boolean }
  const patch: AnnouncementPatch = {}
  if (values.title !== announcement.title) patch.title = values.title
  if (values.body !== announcement.body) patch.body = values.body
  if (values.category !== announcement.category) patch.category = values.category
  if (values.publish !== published) patch.publish = values.publish
  if (Object.keys(patch).length === 0) return

  try {
    await update(announcement.id, patch)
  } catch (error) {
    mutationError.value = requestErrorMessage(error, 'Unable to update the announcement.')
  }
}

const deleteAnnouncement = async (announcement: Announcement) => {
  mutationError.value = ''
  const result = await Swal.fire({
    title: 'Are you sure?',
    text: `Delete "${announcement.title}"?`,
    icon: 'warning',
    background: '#082032',
    color: '#ffffff',
    showCancelButton: true,
    confirmButtonText: 'Yes, delete it',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#dc2626',
    cancelButtonColor: '#1e3a52'
  })
  if (!result.isConfirmed) return

  try {
    await remove(announcement.id)
  } catch (error) {
    mutationError.value = requestErrorMessage(error, 'Unable to delete the announcement.')
  }
}

const getCategoryBadgeClass = (category: string) => {
  const classes: Record<string, string> = {
    flood: 'border-red-400/30 bg-red-500/15 text-red-300',
    evacuation: 'border-amber-400/30 bg-amber-500/15 text-amber-300',
    advisory: 'border-[#4E8D9C]/40 bg-[#4E8D9C]/15 text-[#85C79A]',
    general: 'border-white/15 bg-white/5 text-white/75'
  }
  return classes[category] ?? 'border-white/15 bg-white/5 text-white/75'
}
</script>

<template>
  <div class="space-y-8">
    <div class="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div>
        <p class="text-xs font-bold uppercase tracking-widest text-[#85C79A]">
          Barangay Niog 1 • Public Advisories
        </p>
        <h1 class="mt-1.5 text-3xl font-extrabold tracking-tight text-white">
          Announcements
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
          {{ showCreateForm ? 'Close Form' : '+ New Announcement' }}
        </button>
      </div>
    </div>

    <ErrorNotice v-if="mutationError" :message="mutationError" />
    <ErrorNotice v-else-if="statusCode === 403" message="You don't have access to announcements." />

    <section
      v-if="showCreateForm"
      class="rounded-sm bg-[#082032] p-6 ring-1 ring-[#85C79A]/30"
    >
      <div class="mb-5 flex items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <span class="text-xs font-bold uppercase tracking-widest text-[#85C79A]">
            New Announcement
          </span>
          <h2 class="mt-0.5 text-lg font-extrabold text-white">
            Compose advisory or update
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

      <form class="space-y-4" @submit.prevent="submit(false)">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div class="md:col-span-8">
            <div class="mb-1.5 flex items-center justify-between gap-2">
              <label for="announcement-form-title" class="text-xs font-bold uppercase tracking-wider text-[#85C79A]">
                Title
              </label>
              <span class="text-[11px] tabular-nums text-[#4E8D9C]">
                {{ form.title.length }} / 150
              </span>
            </div>
            <input
              id="announcement-form-title"
              v-model="form.title"
              required
              maxlength="150"
              placeholder="Enter headline..."
              class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white placeholder-white/30 transition focus:border-[#85C79A] focus:outline-none"
            >
          </div>

          <div class="md:col-span-4">
            <label for="announcement-form-category" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
              Category
            </label>
            <select
              id="announcement-form-category"
              v-model="form.category"
              class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white transition focus:border-[#85C79A] focus:outline-none"
            >
              <option value="flood">Flood</option>
              <option value="evacuation">Evacuation</option>
              <option value="advisory">Advisory</option>
              <option value="general">General</option>
            </select>
          </div>
        </div>

        <div>
          <div class="mb-1.5 flex items-center justify-between gap-2">
            <label for="announcement-form-body" class="text-xs font-bold uppercase tracking-wider text-[#85C79A]">
              Message
            </label>
            <span class="text-[11px] tabular-nums text-[#4E8D9C]">
              {{ form.body.length }} / 5000
            </span>
          </div>
          <textarea
            id="announcement-form-body"
            v-model="form.body"
            required
            maxlength="5000"
            rows="6"
            placeholder="Write the full advisory or update for residents..."
            class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white placeholder-white/30 transition focus:border-[#85C79A] focus:outline-none"
          />
        </div>

        <div class="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            :disabled="busy"
            class="cursor-pointer rounded-sm border border-white/15 bg-[#041926] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white/85 transition hover:border-[#85C79A]/50 hover:text-[#EDF7BD] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {{ busy ? 'Saving...' : 'Save draft' }}
          </button>
          <button
            type="button"
            :disabled="busy"
            class="cursor-pointer rounded-sm bg-[#EDF7BD] px-5 py-2 text-xs font-extrabold uppercase tracking-wider text-[#041926] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
            @click="submit(true)"
          >
            {{ busy ? 'Publishing...' : 'Publish now' }}
          </button>
        </div>
      </form>
    </section>

    <div class="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
      <div class="inline-flex rounded-sm bg-[#082032] p-1 ring-1 ring-white/10">
        <button
          type="button"
          class="rounded-sm px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition"
          :class="viewFilter === 'all' ? 'bg-[#4E8D9C] text-[#041926]' : 'text-white/65 hover:text-white'"
          @click="viewFilter = 'all'"
        >
          All ({{ items.length }})
        </button>
        <button
          type="button"
          class="rounded-sm px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition"
          :class="viewFilter === 'published' ? 'bg-[#85C79A] text-[#041926]' : 'text-white/65 hover:text-white'"
          @click="viewFilter = 'published'"
        >
          Published ({{ publishedItems.length }})
        </button>
        <button
          type="button"
          class="rounded-sm px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition"
          :class="viewFilter === 'drafts' ? 'bg-[#EDF7BD] text-[#041926]' : 'text-white/65 hover:text-white'"
          @click="viewFilter = 'drafts'"
        >
          Drafts ({{ draftItems.length }})
        </button>
      </div>

      <span v-if="items.length > 0" class="text-xs font-semibold text-[#4E8D9C]">
        {{ total }} total · Page {{ page }} of {{ totalPages }}
      </span>
    </div>

    <ErrorNotice v-if="errorMessage" :message="errorMessage" />

    <div
      v-else-if="pending"
      class="flex h-48 items-center justify-center rounded-sm bg-[#082032]/70 text-sm text-[#4E8D9C]"
    >
      Loading announcements...
    </div>

    <div
      v-else-if="items.length === 0"
      class="flex h-48 flex-col items-center justify-center gap-3 rounded-sm bg-[#082032]/60 text-sm text-[#4E8D9C]"
    >
      <span>No announcements yet</span>
      <button
        v-if="!showCreateForm"
        type="button"
        class="rounded-sm bg-[#EDF7BD] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#041926] transition hover:bg-white"
        @click="showCreateForm = true"
      >
        + Create first announcement
      </button>
    </div>

    <div v-else class="space-y-10">
      <section v-if="viewFilter !== 'published' && draftItems.length > 0" class="space-y-4">
        <div class="flex items-center gap-2.5">
          <span class="h-2 w-2 rounded-full bg-[#EDF7BD]"></span>
          <h2 class="text-xs font-extrabold uppercase tracking-widest text-[#EDF7BD]">
            Drafts ({{ draftItems.length }})
          </h2>
          <span class="text-xs text-white/45">
            Unpublished • Not visible to residents
          </span>
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <article
            v-for="item in draftItems"
            :key="item.id"
            class="flex flex-col justify-between gap-4 rounded-sm border border-dashed border-[#EDF7BD]/35 bg-[#082032]/55 p-5 transition hover:border-[#EDF7BD]/60"
          >
            <div class="space-y-3">
              <div class="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
                <span class="inline-flex items-center gap-1.5 rounded-sm bg-[#EDF7BD]/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#EDF7BD]">
                  <span class="h-1.5 w-1.5 rounded-full bg-[#EDF7BD]"></span>
                  Draft
                </span>

                <span
                  class="shrink-0 rounded-sm border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider"
                  :class="getCategoryBadgeClass(item.category)"
                >
                  {{ item.category }}
                </span>
              </div>

              <h3 class="text-base font-extrabold leading-snug text-white">
                {{ item.title }}
              </h3>

              <p class="line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-white/70">
                {{ item.body }}
              </p>
            </div>

            <div class="flex flex-wrap items-end justify-between gap-3 border-t border-white/10 pt-3">
              <div class="space-y-0.5 text-[11px] text-[#4E8D9C]">
                <p>By {{ item.created_by_name || 'Unknown' }}</p>
                <p>Updated {{ formatManila(item.updated_at) || 'Date unavailable' }}</p>
              </div>

              <div class="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  :disabled="busy"
                  class="rounded-sm bg-[#041926] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#EDF7BD] ring-1 ring-[#EDF7BD]/30 transition hover:bg-[#123458] disabled:opacity-40"
                  @click="editAnnouncement(item)"
                >
                  Edit / Publish
                </button>
                <button
                  type="button"
                  :disabled="busy"
                  class="rounded-sm border border-red-400/30 bg-red-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-red-300 transition hover:bg-red-500/25 disabled:opacity-40"
                  @click="deleteAnnouncement(item)"
                >
                  Delete
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section v-if="viewFilter !== 'drafts' && publishedItems.length > 0" class="space-y-4">
        <div class="flex items-center gap-2.5">
          <span class="h-2 w-2 rounded-full bg-[#85C79A]"></span>
          <h2 class="text-xs font-extrabold uppercase tracking-widest text-[#85C79A]">
            Published ({{ publishedItems.length }})
          </h2>
          <span class="text-xs text-white/45">
            Live on public announcements page
          </span>
        </div>

        <div class="space-y-4">
          <article
            v-for="item in publishedItems"
            :key="item.id"
            class="rounded-sm bg-[#082032]/90 p-5 ring-1 ring-white/10 transition hover:ring-[#85C79A]/40 sm:p-6"
          >
            <div class="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div class="flex flex-wrap items-center gap-2">
                <span class="inline-flex items-center gap-1.5 rounded-sm border border-[#85C79A]/30 bg-[#85C79A]/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#85C79A]">
                  <span class="h-1.5 w-1.5 rounded-full bg-[#85C79A]"></span>
                  Published
                </span>
                <span
                  class="inline-flex items-center rounded-sm border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider"
                  :class="getCategoryBadgeClass(item.category)"
                >
                  {{ item.category }}
                </span>
              </div>

              <span v-if="item.published_at" class="text-xs font-semibold text-[#85C79A]">
                {{ formatManila(item.published_at) }}
              </span>
            </div>

            <div class="mt-4 space-y-2">
              <h3 class="text-lg font-extrabold leading-snug text-white">
                {{ item.title }}
              </h3>

              <p class="whitespace-pre-line text-sm leading-relaxed text-white/75">
                {{ item.body }}
              </p>
            </div>

            <div class="mt-5 flex flex-col justify-between gap-3 border-t border-white/10 pt-3.5 sm:flex-row sm:items-center">
              <p class="text-xs text-[#4E8D9C]">
                By {{ item.created_by_name || 'Unknown' }}
                · Created {{ formatManila(item.created_at) || 'Date unavailable' }}
                · Updated {{ formatManila(item.updated_at) || 'Date unavailable' }}
              </p>

              <div class="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  :disabled="busy"
                  class="rounded-sm bg-[#041926] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white/85 ring-1 ring-white/15 transition hover:text-[#EDF7BD] hover:ring-[#EDF7BD]/50 disabled:opacity-40"
                  @click="editAnnouncement(item)"
                >
                  Edit
                </button>
                <button
                  type="button"
                  :disabled="busy"
                  class="rounded-sm border border-red-400/30 bg-red-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-red-300 transition hover:bg-red-500/25 disabled:opacity-40"
                  @click="deleteAnnouncement(item)"
                >
                  Delete
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      <div
        v-if="(viewFilter === 'drafts' && draftItems.length === 0) || (viewFilter === 'published' && publishedItems.length === 0)"
        class="flex h-40 items-center justify-center rounded-sm bg-[#082032]/60 text-sm text-[#4E8D9C]"
      >
        No {{ viewFilter }} on this page.
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
        <span class="text-[#4E8D9C]">
          {{ total }} total · Page {{ page }} of {{ totalPages }}
        </span>

        <div class="flex items-center gap-2">
          <button
            type="button"
            :disabled="offset === 0 || pending"
            class="rounded-sm border border-white/15 bg-[#082032] px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-white/85 transition hover:border-[#85C79A]/50 hover:text-[#EDF7BD] disabled:opacity-40"
            @click="previousPage"
          >
            Previous
          </button>
          <button
            type="button"
            :disabled="offset + limit >= total || pending"
            class="rounded-sm border border-white/15 bg-[#082032] px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-white/85 transition hover:border-[#85C79A]/50 hover:text-[#EDF7BD] disabled:opacity-40"
            @click="nextPage"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  </div>
</template>