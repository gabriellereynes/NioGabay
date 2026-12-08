<script setup lang="ts">
useHead({
  title: 'Home | NioGabay',
  meta: [
    {
      name: 'description',
      content: 'NioGabay provides flood monitoring updates and public safety information for Barangay Niog 1, Bacoor City.'
    }
  ]
})

// CURRENT FLOOD STATUS
const {
  status,
  errorMessage: statusError,
  pending: statusPending,
  isOffline,
  hasData,
  lastUpdated
} = useFloodStatus()


// LATEST ANNOUNCEMENTS
const {
  announcements,
  pending: announcementsPending,
  errorMessage: announcementsError
} = useAnnouncements(3)


// FORMAT ANNOUNCEMENT DATE IN PHILIPPINE TIME
const formatAnnouncementDate = (timestamp: string | null | undefined) => {
  if (!timestamp) return 'Date unavailable'

  return new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'long',
    timeZone: 'Asia/Manila'
  }).format(new Date(timestamp))
}


// CONVERT CATEGORY INTO A READABLE LABEL
const getAnnouncementCategory = (category: string) => {
  const categories: Record<string, string> = {
    flood: 'Flood',
    evacuation: 'Evacuation',
    advisory: 'Advisory',
    general: 'General'
  }

  return categories[category.toLowerCase()] ?? 'General'
}


// ANNOUNCEMENT CATEGORY COLORS
const getAnnouncementCategoryStyle = (category: string) => {
  const styles: Record<string, string> = {
    Flood: 'bg-red-100 text-red-800',
    Evacuation: 'bg-amber-100 text-amber-800',
    Advisory: 'bg-blue-100 text-blue-800',
    General: 'bg-slate-100 text-slate-700'
  }

  return styles[category] ?? 'bg-slate-100 text-slate-700'
}


// FLOOD ALERT COLORS
const getAlertClass = (level: string) => {
  const classes: Record<string, string> = {
    normal: 'bg-green-100 text-green-800',
    yellow: 'bg-yellow-100 text-yellow-800',
    orange: 'bg-orange-100 text-orange-800',
    red: 'bg-red-100 text-red-800'
  }

  return classes[level] ?? 'bg-slate-100 text-slate-700'
}


import type { ECharts } from 'echarts'

const chartElement = ref<HTMLDivElement | null>(null)

let chartInstance: ECharts | null = null


// GET ACTUAL READINGS FROM THE PUBLIC API
const {
  chartPoints,
  hasPoints,
  pending,
  errorMessage,
  peak
} = useReadings()


// DEBUG: CHECK THE READINGS RECEIVED FROM THE API
watch(chartPoints, (points) => {
  console.log('Chart points:', points)
  console.log('Number of readings:', points.length)
}, { immediate: true })


// UPDATE THE ECHARTS LINE CHART
const updateChart = () => {
  if (!chartInstance) return

  chartInstance.setOption({
    series: [
      {
        data: chartPoints.value.map(point => [
          point.x,
          point.y
        ])
      }
    ]
  })
}


// RESIZE THE CHART WHEN THE BROWSER WINDOW CHANGES
const resizeChart = () => {
  chartInstance?.resize()
}


// INITIALIZE ECHARTS WHEN THE PAGE LOADS
onMounted(async () => {
  const echarts = await import('echarts')

  if (!chartElement.value) return

  chartInstance = echarts.init(chartElement.value)

  chartInstance.setOption({
    tooltip: {
      trigger: 'axis',
      valueFormatter: (value: number) => `${value} cm`
    },

    grid: {
      left: 55,
      right: 25,
      top: 30,
      bottom: 45,
      containLabel: true
    },

    xAxis: {
      type: 'time',
      boundaryGap: false,
      axisLabel: {
        hideOverlap: true
      }
    },

    yAxis: {
      type: 'value',
      name: 'Water Level (cm)',
      min: 0,
      axisLabel: {
        formatter: '{value} cm'
      }
    },

    series: [
      {
        name: 'Water Level',
        type: 'line',
        smooth: true,
        showSymbol: true,
        symbolSize: 8,
        data: chartPoints.value.map(point => [
          point.x,
          point.y
        ]),
        lineStyle: {
          width: 3,
          color: '#2563EB'
        },
        areaStyle: {
          opacity: 0.12
        }
      }
    ]
  })

  window.addEventListener('resize', resizeChart)
})


// WATCH FOR NEW READINGS FROM THE API
watch(chartPoints, updateChart, { deep: true })


// CLEAN UP WHEN LEAVING THE PAGE
onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeChart)
  chartInstance?.dispose()
  chartInstance = null
})

</script>

<template>
  <main class="scroll-gradient-bg relative isolate min-h-screen overflow-x-hidden text-[#123458] antialiased">

    <!-- FIXED SCROLL-DRIVEN AMBIENT LAYER -->
    <div class="scroll-gradient-layer pointer-events-none fixed inset-0 z-0" aria-hidden="true"></div>

    <!-- FULL-SCREEN HERO / HEADER WITH PHOTO & LIVE SNAPSHOT CARD -->
    <section class="relative z-10 flex min-h-[calc(100svh-68px)] flex-col justify-center overflow-hidden bg-[#123458] px-5 py-12 text-white md:px-8 md:py-16">

      <!-- HERO PHOTO -->
      <img
        src="/assets/images/hero.jpg"
        alt=""
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />

      <!-- PALETTE GRADIENT OVERLAY -->
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#123458]/60 via-[#041926]/50 to-[#4E8D9C]/75"></div>

      <div class="relative mx-auto grid w-full max-w-7xl items-center gap-8 lg:grid-cols-2 lg:gap-12">

        <!-- HERO TEXT -->
        <div class="min-w-0">
          <p class="inline-flex items-center gap-2 rounded-sm border border-[#EDF7BD]/50 bg-[#123458]/70 px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-[#EDF7BD] sm:px-3.5 sm:text-xs">
            <span class="h-2 w-2 shrink-0 rounded-full bg-[#85C79A]"></span>
            Barangay Niog 1 • Bacoor City
          </p>

          <h1 class="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl md:text-6xl">
            NioGabay.
            <span class="text-[#EDF7BD]"></span>
          </h1>

          <p class="mt-4 max-w-xl text-base leading-relaxed text-white/85 md:mt-5 md:text-lg">
            Monitor current flood conditions, receive important announcements,
            and access safety information for your Barangay Niog 1.
          </p>

          <!-- QUICK SAFETY LINKS ABOVE THE FOLD -->
          <div class="mt-7 flex flex-wrap gap-3">
            <NuxtLink
              to="/evacuation-centers"
              class="inline-flex items-center gap-2 rounded-sm border border-[#85C79A]/90 bg-[#123458]/80 px-4 py-2.5 text-xs font-bold uppercase tracking-wider !text-[#85C79A] transition hover:-translate-y-0.5 hover:bg-[#123458]"
            >
              Evacuation Centers →
            </NuxtLink>

            <NuxtLink
              to="/emergency-contacts"
              class="inline-flex items-center gap-2 rounded-sm border border-[#EDF7BD]/90 bg-[#4E8D9C]/35 px-4 py-2.5 text-xs font-bold uppercase tracking-wider !text-[#EDF7BD]  transition hover:-translate-y-0.5 hover:bg-[#4E8D9C]/55"
            >
              Emergency Contacts →
            </NuxtLink>
          </div>
        </div>

        <!-- HERO LIVE SNAPSHOT CARD -->
        <div class="min-w-0 rounded-sm border border-white/25 bg-[#041926]/80 p-6  md:p-8">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3">
            <p class="text-xs font-bold uppercase tracking-widest text-[#EDF7BD]">
              Live Snapshot
            </p>

            <p v-if="status" class="flex items-center gap-2 text-xs font-semibold text-white">
              <span class="relative flex h-2.5 w-2.5 shrink-0">
                <span
                  v-if="status.sensor_online"
                  class="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#85C79A] opacity-75"
                ></span>
                <span
                  class="relative inline-flex h-2.5 w-2.5 rounded-full"
                  :class="status.sensor_online ? 'bg-[#85C79A]' : 'bg-red-400'"
                ></span>
              </span>
              {{ status.sensor_online ? 'Sensor Online' : 'Sensor Offline' }}
            </p>
          </div>

          <div v-if="status && hasData" class="mt-5 flex flex-wrap items-end justify-between gap-4 sm:mt-6">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wider text-white/75">
                {{ isOffline ? 'Last Recorded Level' : 'Water Level' }}
              </p>
              <p class="mt-1 flex items-baseline gap-2">
                <span class="text-4xl font-extrabold tabular-nums tracking-tight text-white sm:text-5xl md:text-6xl">
                  {{ status.water_level_ft ?? '--' }}
                </span>
                <span class="text-lg font-semibold text-white/75">ft</span>
              </p>
            </div>

            <span
              class="inline-flex rounded-sm px-3.5 py-1.5 text-xs font-bold shadow-sm sm:px-4 sm:py-2 sm:text-sm"
              :class="getAlertClass(status.alert_level)"
            >
              {{ status.alert_label }}
            </span>
          </div>

          <p v-else-if="statusPending" class="mt-6 text-sm text-white/80">
            Loading current flood status...
          </p>

          <p v-else class="mt-6 text-sm text-white/80">
            Flood status is not available right now.
          </p>

          <a
            href="#flood-status"
            class="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-[#85C79A] transition hover:text-[#EDF7BD] hover:underline"
          >
            See full details ↓
          </a>
        </div>

      </div>

      <!-- BOTTOM SCROLL CUE -->
      <a
        href="#flood-status"
        class="relative mx-auto mt-10 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white/70 transition hover:text-[#EDF7BD]"
      >
        Scroll for 24h Chart &amp; Updates ↓
      </a>

    </section>

    <!-- MAIN DASHBOARD CONTENT -->
    <div class="relative z-10 mx-auto max-w-7xl space-y-10 px-5 py-8 md:px-8 md:py-10">

      <!-- TIER 1: LIVE STATUS + 24H TREND (SIDE-BY-SIDE BENTO) -->
      <section id="flood-status" class="scroll-mt-24">
        <div class="mb-5 flex items-baseline justify-between border-b-2 border-[#123458]/20 pb-3">
          <div>
            <h2 class="text-xl font-bold text-[#123458]">
              Live Flood Monitoring
            </h2>
            <p class="mt-0.5 text-xs text-[#4E8D9C]">
              Current water-level conditions and 24-hour sensor trends.
            </p>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">

          <!-- LEFT: CURRENT FLOOD STATUS (TWO-TONE CARD) -->
          <div class="min-w-0 lg:col-span-5">
            <!-- LOADING STATE -->
            <div
              v-if="statusPending && !status"
              class="flex h-full flex-col justify-between rounded-sm border-2 border-[#123458] bg-[#F7F2E8] p-6 shadow-[4px_4px_0px_#123458]"
            >
              <div class="animate-pulse space-y-5">
                <div class="flex items-center justify-between">
                  <div class="h-4 w-36 rounded-sm bg-[#4E8D9C]/20"></div>
                  <div class="h-6 w-20 rounded-sm bg-[#4E8D9C]/20"></div>
                </div>
                <div class="h-36 rounded-sm bg-[#4E8D9C]/15"></div>
                <div class="h-14 rounded-sm bg-[#4E8D9C]/15"></div>
              </div>
              <p class="mt-6 text-center text-xs font-medium text-[#4E8D9C]">
                Loading current flood status...
              </p>
            </div>

            <!-- ERROR STATE -->
            <div
              v-else-if="statusError && !status"
              class="flex h-full items-start gap-3 rounded-sm border-2 border-red-400 bg-red-50 p-6 text-sm text-red-800 shadow-[4px_4px_0px_#b91c1c]"
            >
              <svg class="mt-0.5 h-5 w-5 shrink-0 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <p class="font-bold">Unable to load the current flood status</p>
                <p class="mt-1 text-red-700">{{ statusError }}</p>
              </div>
            </div>

            <!-- FLOOD STATUS DATA -->
            <div
              v-else-if="status"
              class="flex h-full flex-col justify-between overflow-hidden rounded-sm border-2 border-[#123458] bg-[#F7F2E8] shadow-[4px_4px_0px_#123458]"
            >
              <div>
                <!-- Navy Header Strip -->
                <div class="flex flex-wrap items-center justify-between gap-2 bg-[#123458] px-5 py-4 text-white sm:px-6">
                  <h3 class="text-sm font-bold uppercase tracking-wide sm:text-base">
                    Current Flood Status
                  </h3>

                  <span
                    class="inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-bold"
                    :class="status.sensor_online
                      ? 'bg-[#85C79A]/20 text-[#85C79A] ring-1 ring-[#85C79A]/50'
                      : 'bg-red-500/20 text-red-300 ring-1 ring-red-400/40'"
                  >
                    <span class="relative flex h-2 w-2 shrink-0">
                      <span
                        v-if="status.sensor_online"
                        class="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#85C79A] opacity-75"
                      ></span>
                      <span
                        class="relative inline-flex h-2 w-2 rounded-full"
                        :class="status.sensor_online ? 'bg-[#85C79A]' : 'bg-red-400'"
                      ></span>
                    </span>
                    {{ status.sensor_online ? 'Online' : 'Offline' }}
                  </span>
                </div>

                <div class="p-5 sm:p-6">
                  <!-- Gauge Readout Well -->
                  <div
                    class="flex items-center justify-between rounded-sm border p-5"
                    :class="isOffline
                      ? 'border-slate-300 bg-slate-100'
                      : 'border-[#4E8D9C]/40 bg-[#E7F2F4]'"
                  >
                    <div class="min-w-0">
                      <p class="text-xs font-bold uppercase tracking-wider text-[#4E8D9C]">
                        {{ isOffline ? 'Last Recorded Level' : 'Water Level' }}
                      </p>

                      <div v-if="hasData" class="mt-2 flex items-baseline gap-2">
                        <span
                          class="text-5xl font-black tabular-nums tracking-tight sm:text-6xl"
                          :class="isOffline ? 'text-slate-500' : 'text-[#123458]'"
                        >
                          {{ status.water_level_ft ?? '--' }}
                        </span>
                        <span class="text-lg font-bold text-[#4E8D9C]">
                          ft
                        </span>
                      </div>

                      <p
                        v-else
                        class="mt-2 text-lg font-bold text-slate-500"
                      >
                        No data yet
                      </p>

                      <p
                        v-if="isOffline && hasData"
                        class="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-amber-800"
                      >
                        <svg class="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Previous reading — not live
                      </p>
                    </div>

                    <!-- Decorative Depth Ruler Ticks -->
                    <div class="hidden flex-col items-end gap-2 pr-1 sm:flex" aria-hidden="true">
                      <div class="h-0.5 w-5 bg-[#4E8D9C]/40"></div>
                      <div class="h-0.5 w-3 bg-[#4E8D9C]/40"></div>
                      <div class="h-0.5 w-6 bg-[#85C79A]"></div>
                      <div class="h-0.5 w-3 bg-[#4E8D9C]/40"></div>
                      <div class="h-0.5 w-5 bg-[#4E8D9C]/40"></div>
                    </div>
                  </div>

                  <!-- Alert Level Strip -->
                  <div class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-[#123458]/20 bg-white px-4 py-3.5">
                    <span class="text-xs font-bold uppercase tracking-wider text-[#123458]">
                      Alert Status
                    </span>

                    <span
                      class="inline-flex items-center gap-2 rounded-sm px-3.5 py-1.5 text-sm font-bold ring-1 ring-inset ring-black/10"
                      :class="getAlertClass(status.alert_level)"
                    >
                      <span class="h-2 w-2 shrink-0 rounded-full bg-current"></span>
                      {{ status.alert_label }}
                    </span>
                  </div>

                  <!-- Warnings -->
                  <div
                    v-if="isOffline"
                    class="mt-4 flex items-start gap-2.5 rounded-sm border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900"
                  >
                    <svg class="mt-0.5 h-4 w-4 shrink-0 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <span>
                      No recent sensor data is available. The displayed reading may be outdated. Please check the last update time.
                    </span>
                  </div>

                  <div
                    v-if="!hasData"
                    class="mt-4 rounded-sm border border-[#4E8D9C]/25 bg-[#4E8D9C]/10 p-3.5 text-xs text-[#123458]"
                  >
                    No water-level readings have been recorded yet.
                  </div>

                  <p
                    v-if="statusError && status"
                    class="mt-3 text-xs font-medium text-red-600"
                  >
                    Unable to refresh the latest status. Showing the previously loaded data.
                  </p>
                </div>
              </div>

              <!-- Footer Timestamp -->
              <div class="flex flex-wrap items-center justify-between gap-2 border-t border-[#123458]/15 bg-white px-5 py-3.5 text-xs text-[#4E8D9C] sm:px-6">
                <span>Last updated</span>
                <span class="font-bold text-[#123458]">{{ lastUpdated }}</span>
              </div>
            </div>
          </div>

          <!-- RIGHT: WATER LEVEL HISTORY (24H CHART) -->
          <div class="min-w-0 lg:col-span-7">
            <div class="flex h-full flex-col justify-between rounded-sm border-2 border-[#123458] bg-[#E7F2F4] p-5 shadow-[4px_4px_0px_#4E8D9C] sm:p-6">
              <div class="mb-4 flex flex-col gap-3 border-b border-[#123458]/15 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div class="min-w-0">
                  <h3 class="text-lg font-bold text-[#123458]">
                    Water Level History
                  </h3>
                  <p class="mt-0.5 text-xs text-[#4E8D9C]">
                    Actual sensor readings from the past 24 hours
                  </p>
                </div>

                <div
                  v-if="hasPoints"
                  class="inline-flex items-center gap-2 self-start rounded-sm border border-[#85C79A]/60 bg-[#123458] px-3.5 py-1.5 text-xs font-semibold text-white sm:self-auto"
                >
                  <span class="text-[#EDF7BD]">24h Peak</span>
                  <span class="tabular-nums text-sm font-bold">{{ peak }} cm</span>
                </div>
              </div>

              <div class="relative min-w-0 flex-1 overflow-hidden rounded-sm border border-[#123458]/15 bg-white p-2">
                <div
                  ref="chartElement"
                  class="h-72 w-full sm:h-80"
                ></div>

                <!-- LOADING STATE -->
                <div
                  v-if="pending && !hasPoints"
                  class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/95"
                >
                  <div class="h-6 w-6 animate-spin rounded-full border-2 border-[#123458] border-t-transparent"></div>
                  <p class="text-xs font-medium text-[#4E8D9C]">
                    Loading water-level readings...
                  </p>
                </div>

                <!-- EMPTY STATE -->
                <div
                  v-else-if="!hasPoints && !errorMessage"
                  class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#F9FBFD] p-6 text-center"
                >
                  <svg class="h-8 w-8 text-[#4E8D9C]/60" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
                  </svg>
                  <p class="text-sm font-medium text-[#4E8D9C]">
                    No readings available for the past 24 hours.
                  </p>
                </div>

                <!-- ERROR STATE -->
                <div
                  v-if="errorMessage"
                  class="mt-3 rounded-sm border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700"
                >
                  {{ errorMessage }}
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      <!-- TIER 2: HIGH-CONTRAST SAFETY ACTIONS -->
      <section>
        <div class="mb-5 flex items-baseline justify-between border-b-2 border-[#123458]/20 pb-3">
          <div>
            <h2 class="text-xl font-bold text-[#123458]">
              Safety Information
            </h2>
            <p class="mt-0.5 text-xs text-[#4E8D9C]">
              Direct access to evacuation sites and emergency hotlines.
            </p>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <NuxtLink
            to="/evacuation-centers"
            class="group relative min-w-0 overflow-hidden rounded-sm border-2 border-[#123458] bg-[#123458] p-6 text-white shadow-[4px_4px_0px_#85C79A] transition hover:-translate-y-0.5 hover:bg-[#194572]"
          >
            <div class="flex items-start justify-between gap-4">
              <div class="min-w-0">
                <span class="inline-block rounded-sm bg-[#4E8D9C]/30 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#85C79A]">
                  Shelter Locator
                </span>
                <h3 class="mt-3 text-xl font-bold text-white">
                  Evacuation Centers
                </h3>
                <p class="mt-2 text-sm leading-relaxed text-white/85">
                  Find evacuation locations, addresses, and available facilities.
                </p>
              </div>

              <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-[#4E8D9C]/25 text-[#85C79A] transition group-hover:bg-[#4E8D9C]/40">
                <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
            </div>

            <div class="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#85C79A]">
              View Centers
              <span class="transition-transform group-hover:translate-x-1" aria-hidden="true">→</span>
            </div>
          </NuxtLink>

          <NuxtLink
            to="/emergency-contacts"
            class="group relative min-w-0 overflow-hidden rounded-sm border-2 border-[#123458] bg-[#366C7A] p-6 text-white shadow-[4px_4px_0px_#123458] transition hover:-translate-y-0.5 hover:bg-[#4E8D9C]"
          >
            <div class="flex items-start justify-between gap-4">
              <div class="min-w-0">
                <span class="inline-block rounded-sm bg-[#123458]/40 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#EDF7BD]">
                  Urgent Assistance
                </span>
                <h3 class="mt-3 text-xl font-bold text-white">
                  Emergency Contacts
                </h3>
                <p class="mt-2 text-sm leading-relaxed text-white/90">
                  Access important emergency contact numbers when assistance is needed.
                </p>
              </div>

              <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-[#123458]/35 text-[#EDF7BD] transition group-hover:bg-[#123458]/50">
                <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
              </div>
            </div>

            <div class="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#EDF7BD]">
              View Contacts
              <span class="transition-transform group-hover:translate-x-1" aria-hidden="true">→</span>
            </div>
          </NuxtLink>
        </div>
      </section>

      <!-- TIER 3: LATEST ANNOUNCEMENTS -->
      <section class="rounded-sm border-2 border-[#123458] bg-[#F7F2E8] p-5 shadow-[4px_4px_0px_#123458] sm:p-6 md:p-8">
        <div class="flex flex-col justify-between gap-3 border-b border-[#123458]/15 pb-5 sm:flex-row sm:items-center">
          <div>
            <h2 class="text-xl font-bold text-[#123458] md:text-2xl">
              Latest Announcements
            </h2>
            <p class="mt-1 text-xs text-[#4E8D9C]">
              Official updates and advisories from Barangay Niog 1
            </p>
          </div>

          <NuxtLink
            to="/announcements"
            class="inline-flex items-center gap-1.5 self-start rounded-sm border-2 border-[#123458] bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#123458] shadow-[2px_2px_0px_#123458] transition hover:-translate-y-0.5 hover:bg-[#123458] hover:text-[#EDF7BD] sm:self-auto"
          >
            View All
            <span aria-hidden="true">→</span>
          </NuxtLink>
        </div>

        <!-- LOADING STATE -->
        <div
          v-if="announcementsPending && announcements.length === 0"
          class="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3"
        >
          <div
            v-for="n in 3"
            :key="n"
            class="animate-pulse rounded-sm border-2 border-[#123458]/20 bg-white p-5"
          >
            <div class="h-5 w-20 rounded-sm bg-[#4E8D9C]/20"></div>
            <div class="mt-4 h-5 w-3/4 rounded-sm bg-[#4E8D9C]/20"></div>
            <div class="mt-3 space-y-2">
              <div class="h-3 w-full rounded-sm bg-[#4E8D9C]/20"></div>
              <div class="h-3 w-5/6 rounded-sm bg-[#4E8D9C]/20"></div>
            </div>
          </div>
          <p class="col-span-full text-center text-xs text-[#4E8D9C]">
            Loading announcements...
          </p>
        </div>

        <!-- ERROR STATE -->
        <div
          v-else-if="announcementsError && announcements.length === 0"
          class="mt-6 rounded-sm border-2 border-red-300 bg-red-50 p-5 text-sm text-red-700"
        >
          Unable to load announcements: {{ announcementsError }}
        </div>

        <!-- EMPTY STATE -->
        <div
          v-else-if="announcements.length === 0"
          class="mt-6 rounded-sm border-2 border-dashed border-[#4E8D9C]/40 bg-white p-10 text-center"
        >
          <p class="text-sm font-medium text-[#4E8D9C]">
            No announcements yet
          </p>
        </div>

        <!-- ANNOUNCEMENT CARDS -->
        <div
          v-else
          class="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3"
        >
          <article
            v-for="(announcement, index) in announcements"
            :key="announcement.id"
            class="flex min-w-0 flex-col justify-between rounded-sm border-2 border-[#123458]/80 p-5 shadow-[3px_3px_0px_#4E8D9C] transition hover:-translate-y-0.5"
            :class="index % 2 === 0 ? 'bg-white' : 'bg-[#E7F2F4]'"
          >
            <div>
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span
                  class="inline-block rounded-sm px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ring-black/5"
                  :class="getAnnouncementCategoryStyle(
                    getAnnouncementCategory(announcement.category)
                  )"
                >
                  {{ getAnnouncementCategory(announcement.category) }}
                </span>

                <time class="text-[11px] font-medium text-[#4E8D9C]">
                  {{ formatAnnouncementDate(announcement.published_at) }}
                </time>
              </div>

              <h3 class="mt-3.5 break-words text-base font-bold leading-snug text-[#123458]">
                {{ announcement.title }}
              </h3>

              <p class="mt-2.5 line-clamp-3 break-words text-sm leading-relaxed text-[#123458]/80">
                {{ announcement.body }}
              </p>
            </div>
          </article>
        </div>
      </section>

    </div>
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