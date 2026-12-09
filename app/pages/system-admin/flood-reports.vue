<script setup lang="ts">
import Swal from 'sweetalert2'
import type { FloodReport, FloodReportInput, FloodReportPatch } from '~~/shared/types/api'

definePageMeta({ layout: 'system-admin', middleware: 'admin', allowedRoles: ['admin'] })

useHead({
  title: 'Flood Reports | NioGabay'
})

const {
  items, total, limit, offset, page, totalPages,
  pending, busy, errorMessage: listError, statusCode,
  previousPage, nextPage, create, update
} = useFloodReports()

const { me, refresh: refreshMe } = useAuth()
await refreshMe()

const navLinks = [
  { label: 'Overview', to: '/system-admin' },
  { label: 'Flood Reports', to: '/system-admin/flood-reports' },
  { label: 'Announcements', to: '/system-admin/announcements' },
  { label: 'Evacuation Centers', to: '/system-admin/evacuation-centers' },
  { label: 'Emergency Contacts', to: '/system-admin/emergency-contacts' },
  { label: 'Users', to: '/system-admin/users' }
]

const blankForm = (): FloodReportInput => ({
  flooded_areas: '',
  passable_roads: '',
  impassable_roads: '',
  families_evacuated: 0,
  individuals_evacuated: 0,
  remarks: ''
})
const form = reactive<FloodReportInput>(blankForm())

const currentPhilippineDateTime = () => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(new Date()).reduce<Record<string, string>>((result, part) => {
    result[part.type] = part.value
    return result
  }, {})
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`
}
const philippineDateTimeToIso = (value: string) => {
  const [date = '', time = ''] = value.split('T')
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number)
  const [hour = 0, minute = 0] = time.split(':').map(Number)
  return new Date(Date.UTC(year, month - 1, day, hour - 8, minute)).toISOString()
}
const reportedAt = ref(currentPhilippineDateTime())
const errorMessage = ref('')

const requestErrorMessage = (error: unknown, fallback: string) => {
  const typedError = error as { data?: { statusMessage?: string }; statusMessage?: string; message?: string }
  return typedError.data?.statusMessage ?? typedError.statusMessage ?? typedError.message ?? fallback
}

const isCount = (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value >= 0

const submit = async () => {
  errorMessage.value = ''
  if (!isCount(form.families_evacuated) || !isCount(form.individuals_evacuated)) {
    errorMessage.value = 'Families and individuals evacuated must be whole numbers of 0 or more.'
    return
  }
  try {
    await create({ ...form, reported_at: philippineDateTimeToIso(reportedAt.value) })
    Object.assign(form, blankForm())
    reportedAt.value = currentPhilippineDateTime()
  } catch (error) {
    errorMessage.value = requestErrorMessage(error, 'Unable to save report.')
  }
}

const formatTime = (value: string) => new Date(value).toLocaleString('en-PH', { timeZone: 'Asia/Manila' })
const toDateTimeInput = (value?: string) => {
  if (!value) return currentPhilippineDateTime()
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(new Date(value)).reduce<Record<string, string>>((result, part) => {
    result[part.type] = part.value
    return result
  }, {})
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`
}

const escapeHtml = (value: string | number | null | undefined) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;')

const clean = (value: string | null | undefined) => (value ?? '').trim() || null
const editReport = async (report: FloodReport, draft?: FloodReportPatch) => {
  const initialDraft: FloodReportPatch = draft ?? {
    reported_at: report.reported_at ?? new Date().toISOString(),
    flooded_areas: report.flooded_areas,
    passable_roads: report.passable_roads,
    impassable_roads: report.impassable_roads,
    families_evacuated: report.families_evacuated,
    individuals_evacuated: report.individuals_evacuated,
    remarks: report.remarks
  }

  const result = await Swal.fire({
    title: 'Edit flood report',
    background: '#082032',
    color: '#ffffff',
    html: `
      <div class="swal-form">
        <label for="reported-at">Date and time</label>
        <input id="reported-at" class="swal2-input" type="datetime-local" value="${toDateTimeInput(initialDraft.reported_at)}">
        <label for="flooded-areas">Flooded areas</label>
        <textarea id="flooded-areas" class="swal2-textarea" maxlength="2000">${escapeHtml(initialDraft.flooded_areas ?? '')}</textarea>
        <label for="passable-roads">Passable roads</label>
        <textarea id="passable-roads" class="swal2-textarea" maxlength="2000">${escapeHtml(initialDraft.passable_roads ?? '')}</textarea>
        <label for="impassable-roads">Impassable roads</label>
        <textarea id="impassable-roads" class="swal2-textarea" maxlength="2000">${escapeHtml(initialDraft.impassable_roads ?? '')}</textarea>
        <label for="families-evacuated">Families evacuated</label>
        <input id="families-evacuated" class="swal2-input" type="number" min="0" step="1" value="${escapeHtml(initialDraft.families_evacuated ?? 0)}">
        <label for="individuals-evacuated">Individuals evacuated</label>
        <input id="individuals-evacuated" class="swal2-input" type="number" min="0" step="1" value="${escapeHtml(initialDraft.individuals_evacuated ?? 0)}">
        <label for="remarks">Extra Remarks</label>
        <textarea id="remarks" class="swal2-textarea" maxlength="2000">${escapeHtml(initialDraft.remarks ?? '')}</textarea>
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: 'Apply Changes',
    cancelButtonText: 'Discard Changes',
    confirmButtonColor: '#4E8D9C',
    cancelButtonColor: '#1e3a52',
    focusConfirm: false,
    preConfirm: () => {
      const reportedAtValue = (document.getElementById('reported-at') as HTMLInputElement).value
      const families = Number((document.getElementById('families-evacuated') as HTMLInputElement).value)
      const individuals = Number((document.getElementById('individuals-evacuated') as HTMLInputElement).value)
      if (!reportedAtValue) {
        Swal.showValidationMessage('Date and time are required.')
        return false
      }
      if (!isCount(families) || !isCount(individuals)) {
        Swal.showValidationMessage('Evacuation counts must be whole numbers of 0 or more.')
        return false
      }
      return {
        reported_at: philippineDateTimeToIso(reportedAtValue),
        flooded_areas: clean((document.getElementById('flooded-areas') as HTMLTextAreaElement).value),
        passable_roads: clean((document.getElementById('passable-roads') as HTMLTextAreaElement).value),
        impassable_roads: clean((document.getElementById('impassable-roads') as HTMLTextAreaElement).value),
        families_evacuated: families,
        individuals_evacuated: individuals,
        remarks: clean((document.getElementById('remarks') as HTMLTextAreaElement).value)
      } satisfies FloodReportPatch
    }
  })

  if (!result.isConfirmed || !result.value) return

  const values = result.value as FloodReportPatch
  const confirmation = await Swal.fire({
    title: 'Confirm report changes',
    background: '#082032',
    color: '#ffffff',
    html: `
      <div class="swal-summary">
        <p><strong>Date and time:</strong> ${escapeHtml(values.reported_at ? formatTime(values.reported_at) : '')}</p>
        <p><strong>Flooded areas:</strong> ${escapeHtml(values.flooded_areas)}</p>
        <p><strong>Passable roads:</strong> ${escapeHtml(values.passable_roads)}</p>
        <p><strong>Impassable roads:</strong> ${escapeHtml(values.impassable_roads)}</p>
        <p><strong>Families evacuated:</strong> ${values.families_evacuated}</p>
        <p><strong>Individuals evacuated:</strong> ${values.individuals_evacuated}</p>
        <p><strong>Extra Remarks:</strong> ${escapeHtml(values.remarks)}</p>
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: 'Confirm',
    cancelButtonText: 'Go back',
    confirmButtonColor: '#4E8D9C',
    cancelButtonColor: '#1e3a52'
  })

  if (!confirmation.isConfirmed) return editReport(report, values)

  const patch: FloodReportPatch = {}
  if (values.reported_at && toDateTimeInput(values.reported_at) !== toDateTimeInput(report.reported_at)) {
    patch.reported_at = values.reported_at
  }
  if (values.flooded_areas !== clean(report.flooded_areas)) patch.flooded_areas = values.flooded_areas
  if (values.passable_roads !== clean(report.passable_roads)) patch.passable_roads = values.passable_roads
  if (values.impassable_roads !== clean(report.impassable_roads)) patch.impassable_roads = values.impassable_roads
  if (values.families_evacuated !== report.families_evacuated) patch.families_evacuated = values.families_evacuated
  if (values.individuals_evacuated !== report.individuals_evacuated) patch.individuals_evacuated = values.individuals_evacuated
  if (values.remarks !== clean(report.remarks)) patch.remarks = values.remarks
  if (Object.keys(patch).length === 0) return

  errorMessage.value = ''
  try {
    await update(report.id, patch)
  } catch (error) {
    errorMessage.value = requestErrorMessage(error, 'Unable to update report.')
  }
}
</script>

<template>
  <div class="space-y-10">
      <div class="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p class="text-xs font-bold uppercase tracking-widest text-[#85C79A]">
            Barangay Niog 1 • Field Operations
          </p>
          <h1 class="mt-1.5 text-3xl font-extrabold tracking-tight text-white">
            Flood Reports
          </h1>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <span class="rounded-sm border border-white/10 bg-[#082032] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[#4E8D9C]">
            {{ total }} Total Reports
          </span>
          <NuxtLink
            to="/system-admin"
            class="rounded-sm border border-white/15 bg-[#082032] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white/85 transition hover:border-[#85C79A]/50 hover:text-[#EDF7BD]"
          >
            ← Overview
          </NuxtLink>
        </div>
      </div>

      <ErrorNotice v-if="errorMessage" :message="errorMessage" />
      <ErrorNotice v-else-if="statusCode === 403" message="You don't have access to flood reports." />

      <div class="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        <section class="space-y-5 lg:col-span-5">
          <div>
            <span class="text-xs font-bold uppercase tracking-widest text-[#4E8D9C]">
              Field Report
            </span>
            <h2 class="mt-0.5 text-lg font-extrabold text-white">
              Record current conditions
            </h2>
          </div>

          <form
            class="space-y-4 rounded-sm bg-[#082032]/85 p-6 ring-1 ring-white/10"
            @submit.prevent="submit"
          >
            <div>
              <label for="report-datetime" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
                Date and time (Philippine time)
              </label>
              <input
                id="report-datetime"
                v-model="reportedAt"
                type="datetime-local"
                required
                class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white transition focus:border-[#85C79A] focus:outline-none"
              >
            </div>

            <div>
              <label for="report-flooded-areas" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
                Flooded areas
              </label>
              <textarea
                id="report-flooded-areas"
                v-model="form.flooded_areas"
                rows="2"
                maxlength="2000"
                placeholder="Streets or zones currently experiencing flooding..."
                class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white placeholder-white/30 transition focus:border-[#85C79A] focus:outline-none"
              />
            </div>

            <div>
              <label for="report-passable-roads" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
                Passable roads
              </label>
              <textarea
                id="report-passable-roads"
                v-model="form.passable_roads"
                rows="2"
                maxlength="2000"
                placeholder="Roads open to all or light vehicles..."
                class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white placeholder-white/30 transition focus:border-[#85C79A] focus:outline-none"
              />
            </div>

            <div>
              <label for="report-impassable-roads" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
                Impassable roads
              </label>
              <textarea
                id="report-impassable-roads"
                v-model="form.impassable_roads"
                rows="2"
                maxlength="2000"
                placeholder="Roads closed or unsafe for vehicles..."
                class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white placeholder-white/30 transition focus:border-[#85C79A] focus:outline-none"
              />
            </div>

            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label for="report-families" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
                  Families evacuated
                </label>
                <input
                  id="report-families"
                  v-model.number="form.families_evacuated"
                  type="number"
                  min="0"
                  step="1"
                  required
                  class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm tabular-nums text-white transition focus:border-[#85C79A] focus:outline-none"
                >
              </div>

              <div>
                <label for="report-individuals" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
                  Individuals evacuated
                </label>
                <input
                  id="report-individuals"
                  v-model.number="form.individuals_evacuated"
                  type="number"
                  min="0"
                  step="1"
                  required
                  class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm tabular-nums text-white transition focus:border-[#85C79A] focus:outline-none"
                >
              </div>
            </div>

            <div>
              <label for="report-remarks" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#85C79A]">
                Extra Remarks
              </label>
              <textarea
                id="report-remarks"
                v-model="form.remarks"
                rows="2"
                maxlength="2000"
                placeholder="Additional field notes or advisories..."
                class="w-full rounded-sm border border-[#4E8D9C]/40 bg-[#041926] px-3 py-2 text-sm text-white placeholder-white/30 transition focus:border-[#85C79A] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              :disabled="busy"
              class="mt-2 w-full cursor-pointer rounded-sm bg-[#EDF7BD] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#041926] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {{ busy ? 'Saving...' : 'Save report' }}
            </button>
          </form>
        </section>

        <section class="space-y-5 lg:col-span-7">
          <div class="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span class="text-xs font-bold uppercase tracking-widest text-[#4E8D9C]">
                Report History
              </span>
              <h2 class="mt-0.5 text-lg font-extrabold text-white">
                Recent reports
              </h2>
            </div>

            <span v-if="items.length > 0" class="text-xs font-semibold text-[#4E8D9C]">
              Page {{ page }} of {{ totalPages }}
            </span>
          </div>

          <ErrorNotice v-if="listError" :message="listError" />
          <div
            v-else-if="pending && items.length === 0"
            class="flex h-48 items-center justify-center rounded-sm bg-[#082032]/70 text-sm text-[#4E8D9C]"
          >
            Loading reports...
          </div>
          <div
            v-else-if="items.length === 0"
            class="flex h-48 items-center justify-center rounded-sm bg-[#082032]/60 text-sm text-[#4E8D9C]"
          >
            No flood reports yet
          </div>

          <div v-else class="divide-y divide-white/10 border-y border-white/10">
            <article
              v-for="report in items"
              :key="report.id"
              class="space-y-3 py-5"
            >
              <div class="flex flex-wrap items-center justify-between gap-3">
                <strong class="text-sm font-extrabold text-[#EDF7BD]">
                  {{ formatTime(report.reported_at) }}
                </strong>

                <button
                  type="button"
                  :disabled="busy"
                  class="rounded-sm bg-[#082032] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white/80 ring-1 ring-white/15 transition hover:text-[#EDF7BD] hover:ring-[#EDF7BD]/50 disabled:opacity-40"
                  @click="editReport(report)"
                >
                  Edit
                </button>
              </div>

              <div class="space-y-1.5 text-sm leading-relaxed text-white/80">
                <p>
                  <span class="font-bold text-[#85C79A]">Flooded areas:</span>
                  {{ report.flooded_areas || 'None recorded.' }}
                </p>
                <p>
                  <span class="font-bold text-[#85C79A]">Passable roads:</span>
                  {{ report.passable_roads || 'None recorded.' }}
                </p>
                <p>
                  <span class="font-bold text-[#85C79A]">Impassable roads:</span>
                  {{ report.impassable_roads || 'None recorded.' }}
                </p>
                <p v-if="report.remarks">
                  <span class="font-bold text-[#4E8D9C]">Remarks:</span>
                  {{ report.remarks }}
                </p>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#4E8D9C]">
                <span>
                  {{ report.families_evacuated }} families · {{ report.individuals_evacuated }} individuals evacuated
                </span>
                <span>
                  Recorded by {{ report.created_by_name || 'Unknown' }}
                </span>
              </div>
            </article>
          </div>

          <div
            v-if="items.length > 0"
            class="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs"
          >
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
        </section>
      </div>
  </div>
</template>