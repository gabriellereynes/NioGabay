<script setup>
import { ref } from 'vue'

const isMenuOpen = ref(false)
const { me } = useAuth()

const navLinks = [
  { label: 'Home', path: '/' },
  { label: 'Announcements', path: '/announcements' },
  { label: 'Evacuation Centers', path: '/evacuation-centers' },
  { label: 'Emergency Contacts', path: '/emergency-contacts' }
]
</script>

<template>
  <header class="sticky top-0 z-50 border-b-2 border-[#123458]/15 bg-[#DED6C9] shadow-xs">
    <nav class="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 md:px-8">
      <NuxtLink
        to="/"
        class="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-[#123458] transition hover:opacity-90"
        @click="isMenuOpen = false"
      >
        <span class="flex h-8 w-8 items-center justify-center rounded-sm bg-[#123458] text-[#EDF7BD]">
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 3 2M3 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 3 2M12 3v7m0 0l-3-3m3 3l3-3" />
          </svg>
        </span>
        <span>Nio<span class="text-[#356C7A]">Gabay</span></span>
      </NuxtLink>

      <div class="hidden items-center gap-1.5 lg:flex">
        <NuxtLink
          v-for="link in navLinks"
          :key="link.path"
          :to="link.path"
          active-class="bg-[#EDF7BD]/85 font-bold text-[#123458] ring-1 ring-inset ring-[#123458]/20"
          exact-active-class="bg-[#EDF7BD]/85 font-bold text-[#123458] ring-1 ring-inset ring-[#123458]/20"
          class="rounded-sm px-3.5 py-2 text-sm font-semibold text-[#123458]/85 transition hover:bg-[#123458]/10 hover:text-[#123458]"
        >
          {{ link.label }}
        </NuxtLink>

        <NuxtLink
          v-if="!me"
          to="/login"
          class="ml-2 rounded-sm border border-[#4E8D9C]/40 bg-[#123458] px-5 py-2 text-sm font-bold !text-[#EDF7BD] shadow-xs transition hover:bg-[#194572]"
        >
          Login
        </NuxtLink>

        <NuxtLink
          v-else
          :to="me.role === 'admin' ? '/system-admin' : '/staff'"
          class="ml-2 rounded-sm border border-[#4E8D9C]/40 bg-[#123458] px-5 py-2 text-sm font-bold !text-[#EDF7BD] shadow-xs transition hover:bg-[#194572]"
        >
          Admin Dashboard
        </NuxtLink>

        <div v-if="me" class="ml-2 flex items-center gap-3 border-l border-[#123458]/20 pl-5">
          <span class="flex items-center gap-2 text-sm font-semibold text-[#123458]">
            {{ me.full_name }}
            <span class="rounded-sm bg-[#123458]/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#123458]">
              {{ me.role }}
            </span>
          </span>
          <LogoutButton />
        </div>
      </div>

      <button
        type="button"
        class="inline-flex items-center justify-center rounded-sm border border-[#123458]/25 bg-[#DED6C9] px-3 py-2 text-xl font-bold text-[#123458] transition hover:bg-[#123458]/10 lg:hidden"
        @click="isMenuOpen = !isMenuOpen"
        :aria-expanded="isMenuOpen"
        aria-label="Toggle navigation menu"
      >
        {{ isMenuOpen ? '✕' : '☰' }}
      </button>
    </nav>

    <div
      v-if="isMenuOpen"
      class="border-t border-[#123458]/15 bg-[#DED6C9] px-5 py-5 lg:hidden"
    >
      <div class="mx-auto flex max-w-7xl flex-col gap-2">
        <NuxtLink
          v-for="link in navLinks"
          :key="link.path"
          :to="link.path"
          active-class="bg-[#EDF7BD]/85 font-bold text-[#123458] ring-1 ring-inset ring-[#123458]/20"
          exact-active-class="bg-[#EDF7BD]/85 font-bold text-[#123458] ring-1 ring-inset ring-[#123458]/20"
          class="rounded-sm px-3.5 py-2.5 text-sm font-semibold text-[#123458]/85 transition hover:bg-[#123458]/10 hover:text-[#123458]"
          @click="isMenuOpen = false"
        >
          {{ link.label }}
        </NuxtLink>

        <NuxtLink
          v-if="!me"
          to="/login"
          class="mt-2 inline-flex w-fit self-start rounded-sm border border-[#4E8D9C]/40 bg-[#123458] px-5 py-2.5 text-center text-sm font-bold !text-[#EDF7BD] shadow-xs transition hover:bg-[#194572]"
          @click="isMenuOpen = false"
        >
          Login
        </NuxtLink>

        <NuxtLink
          v-else
          :to="me.role === 'admin' ? '/system-admin' : '/staff'"
          class="mt-2 inline-flex w-fit self-start rounded-sm border border-[#4E8D9C]/40 bg-[#123458] px-5 py-2.5 text-center text-sm font-bold !text-[#EDF7BD] shadow-xs transition hover:bg-[#194572]"
          @click="isMenuOpen = false"
        >
          Admin Dashboard
        </NuxtLink>

        <div v-if="me" class="mt-3 flex flex-col gap-3 border-t border-[#123458]/15 pt-4">
          <div class="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#123458]">
            <span>{{ me.full_name }}</span>
            <span class="rounded-sm bg-[#123458]/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#123458]">
              {{ me.role }}
            </span>
          </div>
          <LogoutButton @click="isMenuOpen = false" />
        </div>
      </div>
    </div>
  </header>
</template>