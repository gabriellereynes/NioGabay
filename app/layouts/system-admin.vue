<script setup lang="ts">
const route = useRoute()
const { getMe } = useBackend()
const me = await getMe()

const links = [
  { label: 'Dashboard', to: '/system-admin' },
  { label: 'Flood reports', to: '/system-admin/flood-reports' },
  { label: 'Announcements', to: '/system-admin/announcements' },
  { label: 'Evacuation centers', to: '/system-admin/evacuation-centers' },
  { label: 'Emergency contacts', to: '/system-admin/emergency-contacts' },
  { label: 'Users', to: '/system-admin/users' }
]
</script>

<template>
  <div class="min-h-screen bg-[#041926] text-white antialiased">
    <header class="sticky top-0 z-30 border-b border-white/10 bg-[#041926]/95 backdrop-blur-md">
      <div class="border-b border-white/10">
        <div class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 md:px-8">
          <div class="flex shrink-0 items-center gap-3">
            <span class="flex h-8 w-8 items-center justify-center rounded-sm bg-[#123458] text-xs font-black text-[#EDF7BD] ring-1 ring-[#85C79A]/40">
              NG
            </span>
            <div class="flex items-center gap-2">
              <span class="text-base font-extrabold tracking-tight text-white">NioGabay</span>
              <span class="rounded-sm bg-[#85C79A]/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#85C79A]">
                Admin
              </span>
            </div>
          </div>

          <div class="flex shrink-0 items-center gap-4">
            <div class="hidden items-center gap-2.5 text-right sm:flex">
              <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-[#123458] text-xs font-extrabold text-[#EDF7BD] ring-1 ring-white/15">
                {{ me.full_name.charAt(0) }}
              </span>
              <div class="leading-tight">
                <p class="whitespace-nowrap text-xs font-bold text-white">{{ me.full_name }}</p>
                <p class="whitespace-nowrap text-[11px] text-[#4E8D9C]">{{ me.position_title }}</p>
              </div>
            </div>

            <NuxtLink
              to="/"
              class="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-bold uppercase tracking-wider text-[#EDF7BD] transition hover:text-[#85C79A]"
            >
              Public Site ↗
            </NuxtLink>

            <div class="shrink-0 whitespace-nowrap [&_*]:whitespace-nowrap">
              <LogoutButton />
            </div>
          </div>
        </div>
      </div>

      <nav class="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-5 py-2 md:px-8" aria-label="System administration">
        <NuxtLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="shrink-0 whitespace-nowrap rounded-sm px-3 py-1.5 text-xs font-semibold tracking-wide transition"
          :class="route.path === link.to
            ? 'bg-[#123458] text-[#EDF7BD]'
            : 'text-white/65 hover:bg-white/5 hover:text-white'"
        >
          {{ link.label }}
        </NuxtLink>
      </nav>
    </header>

    <main class="mx-auto max-w-6xl px-5 py-10 md:px-8 md:py-12">
      <slot />
    </main>
  </div>
</template>