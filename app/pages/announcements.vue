<script setup lang="ts">
useHead({
  title: 'Announcements | NioGabay',
  meta: [
    {
      name: 'description',
      content: 'View the latest flood advisories, evacuation notices, and public announcements from Barangay Niog.'
    }
  ]
})

// FETCH ALL PUBLISHED ANNOUNCEMENTS
const {
  announcements,
  pending,
  errorMessage
} = useAnnouncements()

// CATEGORY FILTERS
const categories = [
  'All',
  'Flood',
  'Evacuation',
  'Advisory',
  'General'
]

const selectedCategory = ref('All')

// CATEGORY LABELS
const getAnnouncementCategory = (category: string) => {
  const categoryLabels: Record<string, string> = {
    flood: 'Flood',
    evacuation: 'Evacuation',
    advisory: 'Advisory',
    general: 'General'
  }

  return categoryLabels[category.toLowerCase()] ?? 'General'
}

// CATEGORY COLORS
function categoryStyle(category: string) {
  const styles: Record<string, string> = {
    Flood: 'bg-red-100 text-red-800',
    Evacuation: 'bg-amber-100 text-amber-800',
    Advisory: 'bg-blue-100 text-blue-800',
    General: 'bg-slate-100 text-slate-700'
  }

  return styles[category] ?? 'bg-slate-100 text-slate-700'
}

// FILTER ANNOUNCEMENTS
const filteredAnnouncements = computed(() => {
  if (selectedCategory.value === 'All') {
    return announcements.value
  }

  return announcements.value.filter(
    announcement =>
      getAnnouncementCategory(announcement.category) === selectedCategory.value
  )
})

// FORMAT ANNOUNCEMENT DATE
const formatAnnouncementDate = (
  timestamp: string | null | undefined
) => {
  if (!timestamp) return 'Date unavailable'

  return new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'long',
    timeZone: 'Asia/Manila'
  }).format(new Date(timestamp))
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
            Public <span class="text-[#EDF7BD]">Announcements</span>
          </h1>

          <p class="mt-3 max-w-2xl text-sm leading-relaxed text-white/85 md:text-base">
            Stay updated with the latest flood advisories, evacuation notices,
            and official bulletins from Barangay Niog.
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

    <!-- ANNOUNCEMENTS CONTENT -->
    <section class="relative z-10 px-5 py-8 md:px-8 md:py-12">
      <div class="mx-auto grid max-w-7xl grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">

        <!-- LEFT RAIL: STICKY FILTERS -->
        <aside class="min-w-0 lg:sticky lg:top-24 lg:col-span-3">
          <div class="rounded-sm border-2 border-[#123458] bg-[#F7F2E8] p-5 shadow-[4px_4px_0px_#123458]">
            <div class="flex items-center justify-between gap-2 pb-4">
              <h2 class="text-sm font-extrabold uppercase tracking-wider text-[#123458]">
                Filter by Topic
              </h2>
              <span class="rounded-sm bg-[#123458] px-2.5 py-0.5 text-xs font-bold text-[#EDF7BD]">
                {{ filteredAnnouncements.length }}
              </span>
            </div>

            <div class="flex flex-wrap gap-2 lg:flex-col">
              <button
                v-for="category in categories"
                :key="category"
                type="button"
                @click="selectedCategory = category"
                class="flex items-center justify-between rounded-sm border px-3.5 py-2.5 text-left text-xs font-bold uppercase tracking-wider transition"
                :class="selectedCategory === category
                  ? 'border-[#123458] bg-[#123458] text-[#EDF7BD]'
                  : 'border-[#123458]/20 bg-[#DED6C9]/45 text-[#123458]/85 hover:border-[#123458] hover:bg-[#EDF7BD]/70 hover:text-[#123458]'"
              >
                <span>{{ category }}</span>
                <span
                  v-if="selectedCategory === category"
                  class="hidden h-2 w-2 rounded-full bg-[#85C79A] lg:inline-block"
                  aria-hidden="true"
                ></span>
              </button>
            </div>
          </div>
        </aside>

        <!-- RIGHT COLUMN: EDITORIAL DISPATCH STACK -->
        <div class="min-w-0 lg:col-span-9">

          <!-- LOADING STATE -->
          <div
            v-if="pending && announcements.length === 0"
            class="space-y-5"
          >
            <div
              v-for="n in 3"
              :key="n"
              class="animate-pulse rounded-sm border-2 border-[#123458]/20 bg-[#F7F2E8] p-6"
            >
              <div class="flex items-center gap-3">
                <div class="h-5 w-20 rounded-sm bg-[#4E8D9C]/25"></div>
                <div class="h-4 w-28 rounded-sm bg-[#4E8D9C]/20"></div>
              </div>
              <div class="mt-4 h-6 w-2/3 rounded-sm bg-[#4E8D9C]/20"></div>
              <div class="mt-3 space-y-2">
                <div class="h-4 w-full rounded-sm bg-[#4E8D9C]/15"></div>
                <div class="h-4 w-4/5 rounded-sm bg-[#4E8D9C]/15"></div>
              </div>
            </div>
            <p class="text-center text-xs font-medium text-[#4E8D9C]">
              Loading announcements...
            </p>
          </div>

          <!-- ERROR STATE -->
          <div
            v-else-if="errorMessage && announcements.length === 0"
            class="flex items-start gap-3 rounded-sm border-2 border-red-400 bg-red-50 p-6 text-sm text-red-800 shadow-[4px_4px_0px_#b91c1c]"
          >
            <svg class="mt-0.5 h-5 w-5 shrink-0 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div>
              <h3 class="font-bold text-red-900">Unable to load announcements</h3>
              <p class="mt-1 text-red-700">{{ errorMessage }}</p>
            </div>
          </div>

          <!-- ANNOUNCEMENT DISPATCHES -->
          <div
            v-else-if="filteredAnnouncements.length > 0"
            class="space-y-6"
          >
            <article
              v-for="(announcement, index) in filteredAnnouncements"
              :key="announcement.id"
              class="min-w-0 rounded-sm border-2 p-6 transition hover:-translate-y-0.5 sm:p-8"
              :class="index === 0
                ? 'border-[#123458] bg-[#123458] text-white shadow-[5px_5px_0px_#85C79A]'
                : index % 2 === 1
                  ? 'border-[#123458]/80 bg-[#F7F2E8] text-[#123458] shadow-[4px_4px_0px_#4E8D9C]'
                  : 'border-[#123458]/80 bg-[#E7F2F4] text-[#123458] shadow-[4px_4px_0px_#123458]'"
            >
              <div class="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">

                <!-- MAIN CONTENT -->
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2.5">
                    <span
                      v-if="index === 0"
                      class="rounded-sm bg-[#EDF7BD] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#123458]"
                    >
                      Latest Dispatch
                    </span>

                    <span
                      class="inline-block rounded-sm px-2.5 py-1 text-xs font-bold ring-1 ring-inset ring-black/10"
                      :class="categoryStyle(getAnnouncementCategory(announcement.category))"
                    >
                      {{ getAnnouncementCategory(announcement.category) }}
                    </span>

                    <time
                      class="text-xs font-semibold"
                      :class="index === 0 ? 'text-[#85C79A]' : 'text-[#4E8D9C]'"
                    >
                      {{ formatAnnouncementDate(announcement.published_at) }}
                    </time>
                  </div>

                  <h3
                    class="mt-4 break-words font-extrabold leading-snug"
                    :class="index === 0 ? 'text-xl text-white sm:text-2xl' : 'text-lg text-[#123458] sm:text-xl'"
                  >
                    {{ announcement.title }}
                  </h3>

                  <p
                    class="mt-3 max-w-prose break-words text-sm leading-relaxed sm:text-[15px]"
                    :class="index === 0 ? 'text-white/85' : 'text-[#123458]/80'"
                  >
                    {{ announcement.body }}
                  </p>
                </div>

                <!-- DISPATCH INDEX STAMP -->
                <div
                  class="hidden shrink-0 select-none text-right font-black tabular-nums leading-none sm:block"
                  :class="index === 0 ? 'text-4xl text-white/15' : 'text-3xl text-[#123458]/15'"
                  aria-hidden="true"
                >
                  {{ String(index + 1).padStart(2, '0') }}
                </div>

              </div>
            </article>
          </div>

          <!-- EMPTY STATE -->
          <div
            v-else
            class="rounded-sm border-2 border-dashed border-[#123458]/35 bg-[#F7F2E8] px-6 py-16 text-center shadow-[4px_4px_0px_#4E8D9C]"
          >
            <h3 class="text-lg font-bold text-[#123458]">
              No announcements found
            </h3>

            <p class="mt-2 text-sm text-[#4E8D9C]">
              There are currently no announcements under this category.
            </p>

            <button
              type="button"
              @click="selectedCategory = 'All'"
              class="mt-5 inline-flex items-center rounded-sm bg-[#123458] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#EDF7BD] transition hover:bg-[#194572]"
            >
              View all announcements
            </button>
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