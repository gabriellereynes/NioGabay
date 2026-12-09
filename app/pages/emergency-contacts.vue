<script setup lang="ts">
useHead({
  title: 'Emergency Contacts | NioGabay',
  meta: [
    {
      name: 'description',
      content: 'Find important emergency contact numbers for residents of Barangay Niog 1, Bacoor City.'
    }
  ]
})

const {
  emergencyContacts,
  pending,
  errorMessage,
  refresh
} = useEmergencyContacts()

const selectedCategory = ref<string>('All')
const searchQuery = ref('')
const copiedLine = ref<string | null>(null)

const normalizeCategory = (category: string | null | undefined) => {
  if (!category) return 'General'
  const lower = category.trim().toLowerCase()
  const map: Record<string, string> = {
    barangay: 'Barangay',
    police: 'Police',
    fire: 'Fire',
    bdrrmo: 'BDRRMO',
    medical: 'Medical'
  }
  return map[lower] ?? category.trim()
}

const getCategorySubtitle = (category: string) => {
  const subtitles: Record<string, string> = {
    Barangay: 'Hall hotlines, peace & order, and local assistance',
    BDRRMO: 'Disaster response, flood rescue, and operations',
    Police: 'Law enforcement, patrols, and public safety precincts',
    Fire: 'Fire suppression and emergency rescue stations',
    Medical: 'Hospitals, ambulance dispatch, and urgent care',
    General: 'Additional public service and utility hotlines'
  }
  return subtitles[category] ?? 'Official emergency response lines'
}

const availableCategories = computed(() => {
  const priority = ['Barangay', 'BDRRMO', 'Police', 'Fire', 'Medical']
  const found = new Set(
    emergencyContacts.value.map(c => normalizeCategory(c.category))
  )

  const ordered = priority.filter(cat => found.has(cat))
  const extras = [...found]
    .filter(cat => !priority.includes(cat))
    .sort((a, b) => a.localeCompare(b))

  return ['All', ...ordered, ...extras]
})

const filteredContacts = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()

  return emergencyContacts.value.filter(contact => {
    const cat = normalizeCategory(contact.category)
    if (selectedCategory.value !== 'All' && cat !== selectedCategory.value) {
      return false
    }

    if (!q) return true
    return (
      contact.name?.toLowerCase().includes(q) ||
      contact.number?.toLowerCase().includes(q) ||
      cat.toLowerCase().includes(q)
    )
  })
})

const groupedSections = computed(() => {
  const order = availableCategories.value.filter(c => c !== 'All')
  const map = new Map<string, typeof filteredContacts.value>()

  for (const contact of filteredContacts.value) {
    const cat = normalizeCategory(contact.category)
    if (!map.has(cat)) map.set(cat, [])
    map.get(cat)!.push(contact)
  }

  return order
    .filter(cat => map.has(cat))
    .map(cat => ({
      category: cat,
      subtitle: getCategorySubtitle(cat),
      items: map.get(cat)!
    }))
})

const getCategoryDotClass = (category: string) => {
  switch (category.toLowerCase()) {
    case 'barangay':
      return 'bg-[#123458]'
    case 'bdrrmo':
      return 'bg-[#4E8D9C]'
    case 'police':
      return 'bg-indigo-700'
    case 'fire':
      return 'bg-red-600'
    case 'medical':
      return 'bg-[#85C79A]'
    default:
      return 'bg-[#123458]/50'
  }
}

const parsePhoneLines = (raw: string | null | undefined): string[] => {
  if (!raw) return []
  return raw
    .split(/[\r\n/|]+/)
    .map(line => line.trim())
    .filter(Boolean)
}

const getDialHref = (line: string): string | null => {
  const cleaned = line.replace(/\([^()]*\)/g, '').replace(/[^\d+]/g, '')
  return cleaned.length >= 3 ? `tel:${cleaned}` : null
}

const copyNumber = async (line: string) => {
  try {
    await navigator.clipboard.writeText(line)
    copiedLine.value = line
    setTimeout(() => {
      if (copiedLine.value === line) copiedLine.value = null
    }, 1800)
  } catch {
  }
}
</script>

<template>
  <main class="scroll-gradient-bg relative isolate min-h-screen overflow-x-hidden text-[#123458] antialiased">

    <div class="scroll-gradient-layer pointer-events-none fixed inset-0 z-0" aria-hidden="true"></div>

    <section class="relative z-10 overflow-hidden border-b-4 border-[#85C79A] bg-[#123458] px-5 py-12 text-white md:px-8 md:py-16">
      <img
        src="/assets/images/hero.jpg"
        alt=""
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />

      <div class="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#123458]/60 via-[#041926]/50 to-[#4E8D9C]/75"></div>

      <div class="relative mx-auto flex max-w-7xl flex-col justify-between gap-6 md:flex-row md:items-end">
        <div class="min-w-0">
          <p class="inline-flex items-center gap-2 rounded-sm border border-[#EDF7BD]/50 bg-[#123458]/70 px-3.5 py-1.5 text-xs font-bold uppercase tracking-widest text-[#EDF7BD]">
            <span class="h-2 w-2 shrink-0 rounded-full bg-[#85C79A]"></span>
            Barangay Niog 1 • Bacoor City
          </p>

          <h1 class="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl md:text-5xl">
            Emergency <span class="text-[#EDF7BD]">Contacts</span>
          </h1>

          <p class="mt-3 max-w-2xl text-sm leading-relaxed text-white/85 md:text-base">
            Official response directory for Barangay Niog 1—organized by unit so you can
            find the right hotline without digging.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3 md:flex-col md:items-end">
          <NuxtLink
            to="/"
            class="inline-flex w-fit items-center gap-2 rounded-sm border border-white/25 bg-[#041926]/75 px-4 py-2.5 text-xs font-bold uppercase tracking-wider !text-[#EDF7BD] transition hover:bg-[#123458]"
          >
            <span aria-hidden="true">←</span>
            Back to Home
          </NuxtLink>

          <div class="inline-flex items-center gap-3 rounded-sm border border-white/25 bg-[#041926]/80 px-4 py-2 text-xs">
            <span class="font-semibold text-white/80">
              {{ emergencyContacts.length }} Listed Units
            </span>
            <span class="text-white/30" aria-hidden="true">•</span>
            <a
              href="tel:911"
              class="font-extrabold uppercase tracking-wider text-[#85C79A] transition hover:text-[#EDF7BD] hover:underline"
            >
              Dial 911
            </a>
          </div>
        </div>
      </div>
    </section>

    <section class="relative z-10 px-5 py-10 md:px-8 md:py-14">
      <div class="mx-auto max-w-6xl">

        <div class="flex flex-col gap-4 border-b-2 border-[#123458]/20 pb-6 lg:flex-row lg:items-center lg:justify-between">
          <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              v-for="cat in availableCategories"
              :key="cat"
              type="button"
              @click="selectedCategory = cat"
              class="rounded-sm px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider transition"
              :class="selectedCategory === cat
                ? 'bg-[#123458] text-[#EDF7BD]'
                : 'text-[#123458]/70 hover:bg-[#123458]/10 hover:text-[#123458]'"
            >
              {{ cat }}
            </button>
          </div>

          <div class="relative w-full lg:w-72">
            <label for="contacts-search" class="sr-only">Search agency or number</label>
            <svg
              class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4E8D9C]"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2.2"
            >
              <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 103.5 10.5a7.5 7.5 0 0013.15 6.15z" />
            </svg>
            <input
              id="contacts-search"
              v-model="searchQuery"
              type="search"
              placeholder="Search agency or number..."
              class="w-full rounded-sm border-b-2 border-[#123458]/30 bg-white/60 py-2 pl-9 pr-3 text-sm font-medium text-[#123458] placeholder-[#123458]/45 backdrop-blur-xs transition focus:border-[#123458] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div
          v-if="pending && emergencyContacts.length === 0"
          class="divide-y divide-[#123458]/15 py-6"
        >
          <div
            v-for="n in 3"
            :key="n"
            class="grid animate-pulse grid-cols-1 gap-6 py-8 lg:grid-cols-12"
          >
            <div class="space-y-2 lg:col-span-4">
              <div class="h-5 w-28 rounded-sm bg-[#123458]/15"></div>
              <div class="h-4 w-48 rounded-sm bg-[#123458]/10"></div>
            </div>
            <div class="space-y-4 lg:col-span-8">
              <div class="h-10 w-full rounded-sm bg-[#123458]/10"></div>
              <div class="h-10 w-full rounded-sm bg-[#123458]/10"></div>
            </div>
          </div>
        </div>

        <div
          v-else-if="errorMessage && emergencyContacts.length === 0"
          class="mt-8 flex flex-col items-start justify-between gap-4 border-l-4 border-red-600 bg-red-50/90 p-5 text-sm text-red-900 sm:flex-row sm:items-center"
        >
          <div>
            <h3 class="font-bold text-red-950">Unable to load emergency contacts</h3>
            <p class="mt-1 text-red-800">{{ errorMessage }}</p>
          </div>

          <button
            type="button"
            class="shrink-0 rounded-sm bg-red-700 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-800"
            @click="refresh()"
          >
            Try Again
          </button>
        </div>

        <div
          v-else-if="emergencyContacts.length === 0"
          class="py-20 text-center"
        >
          <h3 class="text-lg font-bold text-[#123458]">
            No emergency contacts available
          </h3>
          <p class="mt-1 text-sm text-[#4E8D9C]">
            Official hotlines will appear here once published by Barangay Niog 1.
          </p>
        </div>

        <div
          v-else-if="groupedSections.length === 0"
          class="py-16 text-center"
        >
          <h3 class="text-lg font-bold text-[#123458]">
            No matching contacts found
          </h3>
          <p class="mt-1 text-sm text-[#4E8D9C]">
            Try clearing your search or selecting another unit.
          </p>
          <button
            type="button"
            @click="selectedCategory = 'All'; searchQuery = ''"
            class="mt-5 inline-flex items-center rounded-sm bg-[#123458] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#EDF7BD] transition hover:bg-[#194572]"
          >
            Show All Contacts
          </button>
        </div>

        <div
          v-else
          class="divide-y-2 divide-[#123458]/15"
        >
          <section
            v-for="(group, groupIndex) in groupedSections"
            :key="group.category"
            class="grid grid-cols-1 gap-6 py-10 lg:grid-cols-12 lg:gap-10"
          >
            <div class="lg:col-span-4">
              <div class="lg:sticky lg:top-24">
                <div class="flex items-center gap-2.5">
                  <span
                    class="h-2.5 w-2.5 shrink-0 rounded-full"
                    :class="getCategoryDotClass(group.category)"
                  ></span>
                  <span class="text-xs font-extrabold uppercase tracking-widest text-[#4E8D9C]">
                    0{{ groupIndex + 1 }} • {{ group.items.length }} {{ group.items.length === 1 ? 'Agency' : 'Agencies' }}
                  </span>
                </div>

                <h2 class="mt-2 text-2xl font-black tracking-tight text-[#123458] sm:text-3xl">
                  {{ group.category }}
                </h2>

                <p class="mt-2 max-w-xs text-sm leading-relaxed text-[#123458]/70">
                  {{ group.subtitle }}
                </p>
              </div>
            </div>

            <div class="divide-y divide-[#123458]/15 border-t border-[#123458]/15 lg:col-span-8 lg:border-t-0">
              <div
                v-for="contact in group.items"
                :key="contact.id"
                class="group flex flex-col justify-between gap-3 py-4 transition-colors sm:flex-row sm:items-center sm:py-5"
              >
                <div class="min-w-0 pr-4">
                  <h3 class="text-base font-extrabold text-[#123458] transition-colors group-hover:text-[#366C7A] sm:text-lg">
                    {{ contact.name }}
                  </h3>
                </div>

                <div class="flex flex-wrap items-center gap-x-4 gap-y-2 sm:justify-end">
                  <template v-if="parsePhoneLines(contact.number).length > 0">
                    <div
                      v-for="(line, lineIdx) in parsePhoneLines(contact.number)"
                      :key="lineIdx"
                      class="inline-flex items-center gap-1.5"
                    >
                      <a
                        v-if="getDialHref(line)"
                        :href="getDialHref(line)!"
                        class="inline-flex items-center gap-2 rounded-sm bg-[#123458] px-3.5 py-1.5 text-sm font-bold tabular-nums text-[#EDF7BD] transition hover:bg-[#194572]"
                      >
                        <span>{{ line }}</span>
                        <span class="text-[10px] font-extrabold uppercase tracking-wider text-[#85C79A]">
                          Call
                        </span>
                      </a>

                      <span
                        v-else
                        class="text-sm font-bold text-[#123458]"
                      >
                        {{ line }}
                      </span>

                      <button
                        type="button"
                        @click="copyNumber(line)"
                        :title="`Copy ${line}`"
                        class="inline-flex h-8 w-8 items-center justify-center rounded-sm text-xs font-bold text-[#123458]/60 transition hover:bg-[#123458]/10 hover:text-[#123458]"
                      >
                        <span v-if="copiedLine === line" class="text-emerald-700">✓</span>
                        <svg v-else class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                      </button>
                    </div>
                  </template>

                  <span
                    v-else
                    class="text-xs font-medium text-[#123458]/50"
                  >
                    Number unavailable
                  </span>
                </div>
              </div>
            </div>
          </section>
        </div>

        <div class="mt-4 flex flex-col justify-between gap-4 border-t-2 border-[#123458]/20 pt-6 text-sm sm:flex-row sm:items-center">
          <p class="max-w-2xl leading-relaxed text-[#123458]/75">
            <strong class="font-extrabold text-[#123458]">Emergency Reminder:</strong>
            Remain calm, state your exact street or landmark in Barangay Niog 1 clearly, and follow official evacuation advisories.
          </p>

          <a
            href="tel:911"
            class="inline-flex w-fit shrink-0 items-center gap-2 font-extrabold uppercase tracking-wider text-[#123458] underline decoration-[#85C79A] decoration-2 underline-offset-4 transition hover:text-[#4E8D9C]"
          >
            National Emergency 911 →
          </a>
        </div>

      </div>
    </section>

  </main>
</template>

<style scoped>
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