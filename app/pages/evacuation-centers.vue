<script setup lang="ts">
useHead({
  title: 'Evacuation Centers | NioGabay',
  meta: [
    {
      name: 'description',
      content: 'View evacuation center locations and availability in Barangay Niog.'
    }
  ]
})

// FETCH EVACUATION CENTERS FROM PUBLIC API
const {
  evacuationCenters,
  pending,
  errorMessage,
  refresh
} = useEvacuationCenters()

// FILTER & SEARCH STATE
const statusFilter = ref<'all' | 'open' | 'closed'>('all')
const searchQuery = ref('')

// COMPUTED STATS
const openCentersCount = computed(() =>
  evacuationCenters.value.filter(c => c.is_open).length
)

const totalOpenCapacity = computed(() =>
  evacuationCenters.value
    .filter(c => c.is_open && typeof c.capacity === 'number')
    .reduce((sum, c) => sum + (c.capacity ?? 0), 0)
)

// SEARCH-FILTERED BASE LIST
const searchedCenters = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return evacuationCenters.value

  return evacuationCenters.value.filter(center =>
    center.name?.toLowerCase().includes(q) ||
    center.address?.toLowerCase().includes(q) ||
    center.contact_person?.toLowerCase().includes(q) ||
    center.notes?.toLowerCase().includes(q)
  )
})

// SPLIT INTO OPEN AND CLOSED GROUPS FOR CLEAR VISUAL SEPARATION
const openCenters = computed(() => {
  if (statusFilter.value === 'closed') return []
  return searchedCenters.value.filter(c => c.is_open)
})

const closedCenters = computed(() => {
  if (statusFilter.value === 'open') return []
  return searchedCenters.value.filter(c => !c.is_open)
})

const totalDisplayedCount = computed(() =>
  openCenters.value.length + closedCenters.value.length
)

// HELPER: GOOGLE MAPS SEARCH URL
const getMapsUrl = (name: string, address?: string | null) => {
  const query = [name, address, 'Barangay Niog, Bacoor, Cavite']
    .filter(Boolean)
    .join(', ')
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

// HELPER: SANITIZE PHONE NUMBER FOR TEL: LINK
const formatTelHref = (phone: string) => {
  return `tel:${phone.replace(/[^\d+]/g, '')}`
}
</script>

<template>
  <main class="scroll-gradient-bg relative isolate min-h-screen overflow-x-hidden text-[#123458] antialiased">

    <!-- FIXED SCROLL-DRIVEN AMBIENT LAYER -->
    <div class="scroll-gradient-layer pointer-events-none fixed inset-0 z-0" aria-hidden="true"></div>

    <!-- PAGE HEADER -->
    <section class="relative z-10 overflow-hidden border-b-4 border-[#85C79A] bg-gradient-to-br from-[#123458] via-[#123458] to-[#4E8D9C] px-5 py-12 text-white md:px-8 md:py-16">
      <div class="mx-auto flex max-w-7xl flex-col justify-between gap-6 md:flex-row md:items-end">
        <div class="min-w-0">
          <p class="inline-flex items-center gap-2 rounded-sm border border-[#EDF7BD]/50 bg-[#123458]/70 px-3.5 py-1.5 text-xs font-bold uppercase tracking-widest text-[#EDF7BD]">
            <span class="h-2 w-2 shrink-0 rounded-full bg-[#85C79A]"></span>
            Barangay Niog • Bacoor City
          </p>

          <h1 class="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl md:text-5xl">
            Evacuation <span class="text-[#EDF7BD]">Centers</span>
          </h1>

          <p class="mt-3 max-w-2xl text-sm leading-relaxed text-white/85 md:text-base">
            Locate designated safe shelters, check live operational status, and contact
            site coordinators across Barangay Niog during emergencies.
          </p>
        </div>

        <NuxtLink
          to="/"
          class="inline-flex w-fit items-center gap-2 rounded-sm border border-white/25 bg-[#123458]/70 px-4 py-2.5 text-xs font-bold uppercase tracking-wider !text-[#EDF7BD] transition hover:bg-[#123458]"
        >
          <span aria-hidden="true">←</span>
          Back to Home
        </NuxtLink>
      </div>
    </section>

    <!-- MAIN CONTENT -->
    <section class="relative z-10 px-5 py-8 md:px-8 md:py-12">
      <div class="mx-auto max-w-7xl space-y-8">

        <!-- TOP COMMAND BAR: READINESS METRICS + FILTERS -->
        <div class="grid grid-cols-1 gap-4 lg:grid-cols-12">

          <!-- LIVE READINESS TILES -->
          <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:col-span-5">
            <div class="rounded-sm border-2 border-[#123458] bg-[#123458] p-4 text-white shadow-[4px_4px_0px_#85C79A]">
              <p class="text-[11px] font-bold uppercase tracking-wider text-[#85C79A]">
                Open Shelters
              </p>
              <p class="mt-1.5 text-2xl font-black tabular-nums text-[#EDF7BD] sm:text-3xl">
                {{ openCentersCount }}
                <span class="text-sm font-semibold text-white/60">/ {{ evacuationCenters.length }}</span>
              </p>
            </div>

            <div class="rounded-sm border-2 border-[#123458] bg-[#F7F2E8] p-4 shadow-[4px_4px_0px_#4E8D9C]">
              <p class="text-[11px] font-bold uppercase tracking-wider text-[#4E8D9C]">
                Active Capacity
              </p>
              <p class="mt-1.5 text-2xl font-black tabular-nums text-[#123458] sm:text-3xl">
                {{ totalOpenCapacity.toLocaleString() }}
                <span class="text-xs font-bold uppercase text-[#123458]/60">pax</span>
              </p>
            </div>

            <div class="col-span-2 flex flex-col justify-between rounded-sm border-2 border-[#123458] bg-[#E7F2F4] p-4 shadow-[4px_4px_0px_#123458] sm:col-span-1">
              <p class="text-[11px] font-bold uppercase tracking-wider text-[#4E8D9C]">
                Directory Sync
              </p>
              <button
                type="button"
                @click="refresh()"
                :disabled="pending"
                class="mt-2 inline-flex w-fit items-center gap-1.5 rounded-sm bg-[#123458] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#EDF7BD] transition hover:bg-[#194572] disabled:opacity-50"
              >
                <svg
                  class="h-3.5 w-3.5"
                  :class="{ 'animate-spin': pending }"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2.5"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                {{ pending ? 'Syncing' : 'Refresh' }}
              </button>
            </div>
          </div>

          <!-- SEARCH & STATUS FILTER BAR -->
          <div class="flex flex-col justify-between gap-3 rounded-sm border-2 border-[#123458] bg-[#F7F2E8] p-4 shadow-[4px_4px_0px_#123458] sm:flex-row sm:items-center lg:col-span-7">
            <!-- SEARCH INPUT -->
            <div class="relative flex-1">
              <svg
                class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4E8D9C]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2.5"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 103.5 10.5a7.5 7.5 0 0013.15 6.15z" />
              </svg>
              <input
                v-model="searchQuery"
                type="search"
                placeholder="Search school, covered court, street, or coordinator..."
                class="w-full rounded-sm border-2 border-[#123458]/30 bg-white py-2 pl-9 pr-3 text-sm font-medium text-[#123458] placeholder-[#123458]/45 transition focus:border-[#123458] focus:outline-none"
              />
            </div>

            <!-- SEGMENTED STATUS TABS -->
            <div class="flex shrink-0 rounded-sm border-2 border-[#123458] bg-[#DED6C9]/60 p-1">
              <button
                v-for="tab in ([
                  { id: 'all', label: 'All' },
                  { id: 'open', label: 'Open Now' },
                  { id: 'closed', label: 'Closed' }
                ] as const)"
                :key="tab.id"
                type="button"
                @click="statusFilter = tab.id"
                class="rounded-sm px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider transition"
                :class="statusFilter === tab.id
                  ? 'bg-[#123458] text-[#EDF7BD]'
                  : 'text-[#123458]/75 hover:text-[#123458]'"
              >
                {{ tab.label }}
              </button>
            </div>
          </div>

        </div>

        <!-- LOADING STATE -->
        <div
          v-if="pending && evacuationCenters.length === 0"
          class="space-y-5"
        >
          <div
            v-for="n in 3"
            :key="n"
            class="animate-pulse rounded-sm border-2 border-[#123458]/20 bg-[#F7F2E8] p-6"
          >
            <div class="flex items-center justify-between">
              <div class="h-6 w-24 rounded-sm bg-[#4E8D9C]/25"></div>
              <div class="h-6 w-12 rounded-sm bg-[#4E8D9C]/15"></div>
            </div>
            <div class="mt-4 h-7 w-1/2 rounded-sm bg-[#4E8D9C]/20"></div>
            <div class="mt-3 h-4 w-2/3 rounded-sm bg-[#4E8D9C]/15"></div>
          </div>
          <p class="text-center text-xs font-semibold uppercase tracking-wider text-[#4E8D9C]">
            Loading evacuation centers...
          </p>
        </div>

        <!-- ERROR STATE -->
        <div
          v-else-if="errorMessage && evacuationCenters.length === 0"
          class="flex flex-col items-start justify-between gap-4 rounded-sm border-2 border-red-500 bg-red-50 p-6 text-sm text-red-900 shadow-[4px_4px_0px_#b91c1c] sm:flex-row sm:items-center"
        >
          <div class="flex items-start gap-3">
            <svg class="mt-0.5 h-5 w-5 shrink-0 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div>
              <h3 class="font-extrabold text-red-950">Unable to load evacuation centers</h3>
              <p class="mt-1 text-red-800">{{ errorMessage }}</p>
            </div>
          </div>

          <button
            type="button"
            class="shrink-0 rounded-sm bg-red-700 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-800"
            @click="refresh()"
          >
            Try Again
          </button>
        </div>

        <!-- EMPTY DATABASE STATE -->
        <div
          v-else-if="evacuationCenters.length === 0"
          class="rounded-sm border-2 border-dashed border-[#123458]/35 bg-[#F7F2E8] px-6 py-16 text-center shadow-[4px_4px_0px_#4E8D9C]"
        >
          <h3 class="text-lg font-extrabold text-[#123458]">
            No evacuation centers registered
          </h3>
          <p class="mt-2 text-sm text-[#4E8D9C]">
            Official shelter listings will appear here once published by Barangay Niog.
          </p>
        </div>

        <!-- EMPTY FILTER STATE -->
        <div
          v-else-if="totalDisplayedCount === 0"
          class="rounded-sm border-2 border-dashed border-[#123458]/35 bg-[#F7F2E8] px-6 py-14 text-center shadow-[4px_4px_0px_#4E8D9C]"
        >
          <h3 class="text-lg font-extrabold text-[#123458]">
            No matching evacuation centers
          </h3>
          <p class="mt-2 text-sm text-[#4E8D9C]">
            Try clearing your search term or switching the status filter.
          </p>
          <button
            type="button"
            @click="statusFilter = 'all'; searchQuery = ''"
            class="mt-5 inline-flex items-center rounded-sm bg-[#123458] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#EDF7BD] transition hover:bg-[#194572]"
          >
            Reset Filters
          </button>
        </div>

        <!-- SHELTER SECTIONS -->
        <div
          v-else
          class="space-y-8"
        >
          <!-- ========================================== -->
          <!-- SECTION 1: OPEN & ACCEPTING CENTERS        -->
          <!-- ========================================== -->
          <div v-if="openCenters.length > 0" class="space-y-6">
            <!-- OPTIONAL SECTION LABEL WHEN BOTH GROUPS ARE VISIBLE -->
            <div
              v-if="statusFilter === 'all' && closedCenters.length > 0"
              class="flex items-center gap-3"
            >
              <span class="inline-flex items-center gap-2 rounded-sm border-2 border-[#123458] bg-[#85C79A] px-3 py-1 text-xs font-black uppercase tracking-wider text-[#123458] shadow-[2px_2px_0px_#123458]">
                <span class="h-2 w-2 animate-pulse rounded-full bg-[#123458]"></span>
                Active / Open Shelters ({{ openCenters.length }})
              </span>
              <div class="h-0.5 flex-1 bg-[#123458]/20"></div>
            </div>

            <article
              v-for="(center, index) in openCenters"
              :key="center.id"
              class="group relative overflow-hidden rounded-sm border-2 border-[#123458] transition hover:-translate-y-0.5"
              :class="index % 2 === 0
                ? 'bg-[#F7F2E8] shadow-[5px_5px_0px_#85C79A]'
                : 'bg-[#E7F2F4] shadow-[5px_5px_0px_#4E8D9C]'"
            >
              <!-- LEFT ACCENT STRIPE -->
              <div class="absolute inset-y-0 left-0 w-1.5 bg-[#85C79A]" aria-hidden="true"></div>

              <div class="grid grid-cols-1 lg:grid-cols-12">

                <!-- LEFT / MAIN SHELTER DETAILS -->
                <div class="flex flex-col justify-between p-6 pl-7 sm:p-7 sm:pl-8 lg:col-span-8">
                  <div>
                    <!-- TOP META ROW -->
                    <div class="flex flex-wrap items-center justify-between gap-3">
                      <div class="flex flex-wrap items-center gap-2.5">
                        <span class="inline-flex items-center gap-2 rounded-sm bg-[#123458] px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#EDF7BD]">
                          <span class="h-2 w-2 animate-pulse rounded-full bg-[#85C79A]"></span>
                          Open & Accepting
                        </span>

                        <span class="text-xs font-bold uppercase tracking-widest text-[#4E8D9C]">
                          Designated Shelter
                        </span>
                      </div>

                      <span
                        class="select-none text-2xl font-black tabular-nums leading-none text-[#123458]/15 sm:text-3xl"
                        aria-hidden="true"
                      >
                        #{{ String(index + 1).padStart(2, '0') }}
                      </span>
                    </div>

                    <!-- FACILITY NAME -->
                    <h3 class="mt-4 text-xl font-extrabold leading-snug text-[#123458] sm:text-2xl">
                      {{ center.name }}
                    </h3>

                    <!-- ADDRESS + DIRECTIONS LINK -->
                    <div class="mt-3 flex flex-wrap items-start justify-between gap-3">
                      <p class="flex items-start gap-2 text-sm leading-relaxed text-[#123458]/80">
                        <svg class="mt-0.5 h-4 w-4 shrink-0 text-[#4E8D9C]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>{{ center.address || 'Address not provided' }}</span>
                      </p>

                      <a
                        v-if="center.address || center.name"
                        :href="getMapsUrl(center.name, center.address)"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-[#123458] bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#123458] transition hover:bg-[#EDF7BD]"
                      >
                        <span>Open Map</span>
                        <span aria-hidden="true">↗</span>
                      </a>
                    </div>
                  </div>

                  <!-- REDESIGNED SITE ADVISORY & NOTES (NO LEFT VERTICAL LINE) -->
                  <div
                    v-if="center.notes"
                    class="mt-5 rounded-sm border border-[#123458]/20 bg-white/85 p-3.5"
                  >
                    <div class="flex items-center gap-2">
                      <span class="inline-flex items-center gap-1 rounded-sm bg-[#4E8D9C]/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#123458]">
                        <svg class="h-3 w-3 text-[#4E8D9C]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Site Advisory
                      </span>
                    </div>
                    <p class="mt-2 text-sm leading-relaxed text-[#123458]/85">
                      {{ center.notes }}
                    </p>
                  </div>
                </div>

                <!-- RIGHT / TELEMETRY & DISPATCH DOCK -->
                <div class="flex flex-col justify-between gap-5 border-t-2 border-dashed border-[#123458]/25 bg-white/65 p-6 lg:col-span-4 lg:border-l-2 lg:border-t-0">
                  <div class="space-y-4">
                    <div>
                      <p class="text-[11px] font-bold uppercase tracking-wider text-[#4E8D9C]">
                        Maximum Capacity
                      </p>
                      <p class="mt-1 text-lg font-extrabold text-[#123458]">
                        {{ center.capacity != null ? `${center.capacity.toLocaleString()} people` : 'Not specified' }}
                      </p>
                    </div>

                    <div>
                      <p class="text-[11px] font-bold uppercase tracking-wider text-[#4E8D9C]">
                        Site Coordinator
                      </p>
                      <p class="mt-1 text-sm font-bold text-[#123458]">
                        {{ center.contact_person || 'Barangay Duty Officer' }}
                      </p>
                    </div>
                  </div>

                  <div class="pt-2">
                    <p class="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#4E8D9C]">
                      Emergency Hotline
                    </p>

                    <a
                      v-if="center.contact_number"
                      :href="formatTelHref(center.contact_number)"
                      class="flex w-full items-center justify-between rounded-sm border-2 border-[#123458] bg-[#123458] px-3.5 py-2.5 text-sm font-extrabold text-[#EDF7BD] transition hover:bg-[#194572]"
                    >
                      <span class="truncate">{{ center.contact_number }}</span>
                      <span class="ml-2 shrink-0 rounded-sm bg-[#85C79A] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#123458]">
                        Call
                      </span>
                    </a>

                    <div
                      v-else
                      class="rounded-sm border border-[#123458]/20 bg-white/60 px-3.5 py-2 text-xs font-semibold text-[#123458]/55"
                    >
                      No direct line listed
                    </div>
                  </div>
                </div>

              </div>
            </article>
          </div>

          <!-- ========================================== -->
          <!-- DISTINCTIVE DIVIDER WHEN FILTER IS "ALL"   -->
          <!-- ========================================== -->
          <div
            v-if="statusFilter === 'all' && openCenters.length > 0 && closedCenters.length > 0"
            class="relative py-3"
            role="separator"
            aria-label="Closed and Standby Evacuation Centers"
          >
            <div class="flex items-center gap-4">
              <div class="h-0.5 flex-1 border-t-2 border-dashed border-[#123458]/35"></div>
              <div class="inline-flex items-center gap-2.5 rounded-sm border-2 border-[#123458] bg-[#DED6C9] px-4 py-1.5 shadow-[3px_3px_0px_#123458]">
                <span class="h-2.5 w-2.5 rounded-full bg-red-600"></span>
                <span class="text-xs font-black uppercase tracking-wider text-[#123458]">
                  Closed / Standby Shelters ({{ closedCenters.length }})
                </span>
              </div>
              <div class="h-0.5 flex-1 border-t-2 border-dashed border-[#123458]/35"></div>
            </div>
          </div>

          <!-- ========================================== -->
          <!-- SECTION 2: CLOSED / STANDBY CENTERS        -->
          <!-- ========================================== -->
          <div v-if="closedCenters.length > 0" class="space-y-6">
            <article
              v-for="(center, index) in closedCenters"
              :key="center.id"
              class="group relative overflow-hidden rounded-sm border-2 border-[#123458]/55 bg-[#F7F2E8]/80 shadow-[4px_4px_0px_#123458]/35 transition hover:-translate-y-0.5 hover:border-[#123458]/80"
            >
              <!-- LEFT ACCENT STRIPE -->
              <div class="absolute inset-y-0 left-0 w-1.5 bg-red-400" aria-hidden="true"></div>

              <div class="grid grid-cols-1 lg:grid-cols-12">

                <!-- LEFT / MAIN SHELTER DETAILS -->
                <div class="flex flex-col justify-between p-6 pl-7 sm:p-7 sm:pl-8 lg:col-span-8">
                  <div>
                    <!-- TOP META ROW -->
                    <div class="flex flex-wrap items-center justify-between gap-3">
                      <div class="flex flex-wrap items-center gap-2.5">
                        <span class="inline-flex items-center gap-2 rounded-sm border border-red-300 bg-red-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-red-900">
                          <span class="h-2 w-2 rounded-full bg-red-600"></span>
                          Closed / Standby
                        </span>

                        <span class="text-xs font-bold uppercase tracking-widest text-[#4E8D9C]">
                          Designated Shelter
                        </span>
                      </div>

                      <span
                        class="select-none text-2xl font-black tabular-nums leading-none text-[#123458]/10 sm:text-3xl"
                        aria-hidden="true"
                      >
                        #{{ String(openCenters.length + index + 1).padStart(2, '0') }}
                      </span>
                    </div>

                    <!-- FACILITY NAME -->
                    <h3 class="mt-4 text-xl font-extrabold leading-snug text-[#123458]/90 sm:text-2xl">
                      {{ center.name }}
                    </h3>

                    <!-- ADDRESS + DIRECTIONS LINK -->
                    <div class="mt-3 flex flex-wrap items-start justify-between gap-3">
                      <p class="flex items-start gap-2 text-sm leading-relaxed text-[#123458]/75">
                        <svg class="mt-0.5 h-4 w-4 shrink-0 text-[#4E8D9C]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>{{ center.address || 'Address not provided' }}</span>
                      </p>

                      <a
                        v-if="center.address || center.name"
                        :href="getMapsUrl(center.name, center.address)"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-[#123458]/60 bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#123458] transition hover:bg-[#EDF7BD]"
                      >
                        <span>Open Map</span>
                        <span aria-hidden="true">↗</span>
                      </a>
                    </div>
                  </div>

                  <!-- REDESIGNED SITE ADVISORY & NOTES (NO LEFT VERTICAL LINE) -->
                  <div
                    v-if="center.notes"
                    class="mt-5 rounded-sm border border-[#123458]/15 bg-white/75 p-3.5"
                  >
                    <div class="flex items-center gap-2">
                      <span class="inline-flex items-center gap-1 rounded-sm bg-[#DED6C9]/70 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#123458]/80">
                        <svg class="h-3 w-3 text-[#4E8D9C]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Site Advisory
                      </span>
                    </div>
                    <p class="mt-2 text-sm leading-relaxed text-[#123458]/80">
                      {{ center.notes }}
                    </p>
                  </div>
                </div>

                <!-- RIGHT / TELEMETRY & DISPATCH DOCK -->
                <div class="flex flex-col justify-between gap-5 border-t-2 border-dashed border-[#123458]/20 bg-[#DED6C9]/35 p-6 lg:col-span-4 lg:border-l-2 lg:border-t-0">
                  <div class="space-y-4">
                    <div>
                      <p class="text-[11px] font-bold uppercase tracking-wider text-[#4E8D9C]">
                        Maximum Capacity
                      </p>
                      <p class="mt-1 text-lg font-extrabold text-[#123458]/85">
                        {{ center.capacity != null ? `${center.capacity.toLocaleString()} people` : 'Not specified' }}
                      </p>
                    </div>

                    <div>
                      <p class="text-[11px] font-bold uppercase tracking-wider text-[#4E8D9C]">
                        Site Coordinator
                      </p>
                      <p class="mt-1 text-sm font-bold text-[#123458]/85">
                        {{ center.contact_person || 'Barangay Duty Officer' }}
                      </p>
                    </div>
                  </div>

                  <div class="pt-2">
                    <p class="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#4E8D9C]">
                      Emergency Hotline
                    </p>

                    <a
                      v-if="center.contact_number"
                      :href="formatTelHref(center.contact_number)"
                      class="flex w-full items-center justify-between rounded-sm border-2 border-[#123458]/75 bg-white px-3.5 py-2.5 text-sm font-extrabold text-[#123458] transition hover:bg-[#EDF7BD]"
                    >
                      <span class="truncate">{{ center.contact_number }}</span>
                      <span class="ml-2 shrink-0 rounded-sm bg-[#DED6C9] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#123458]">
                        Call
                      </span>
                    </a>

                    <div
                      v-else
                      class="rounded-sm border border-[#123458]/20 bg-white/60 px-3.5 py-2 text-xs font-semibold text-[#123458]/55"
                    >
                      No direct line listed
                    </div>
                  </div>
                </div>

              </div>
            </article>
          </div>
        </div>

      </div>
    </section>

  </main>
</template>

<style scoped>
/* Fallback gradient using #DED6C9 and soft washes of #4E8D9C, #85C79A, #EDF7BD */
.scroll-gradient-bg {
  background: linear-gradient(
    180deg,
    #DED6C9 0%,
    #e8f3f5 24%,
    #DED6C9 48%,
    #eaf6ed 70%,
    #f6fbe0 86%,
    #DED6C9 100%
  );
}

/* Fixed viewport layer that sits at z-0 inside isolated <main> */
.scroll-gradient-layer {
  background: linear-gradient(
    165deg,
    #DED6C9 0%,
    #e5f2f5 20%,
    #DED6C9 38%,
    #e6f4ea 58%,
    #f7fce2 74%,
    #DED6C9 90%,
    #e9f3f6 100%
  );
  background-size: 100% 300%;
  background-position: 0% 0%;
}

@supports (animation-timeline: scroll()) {
  .scroll-gradient-layer {
    animation: shift-on-scroll linear both;
    animation-timeline: scroll(root);
  }
}

@keyframes shift-on-scroll {
  from {
    background-position: 0% 0%;
  }
  to {
    background-position: 0% 100%;
  }
}
</style>