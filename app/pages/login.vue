<script setup lang="ts">
import { Mail, Lock, Eye, EyeOff, ArrowLeft } from '@lucide/vue'

useHead({
  title: 'Login | NioGabay',
})

const { login } = useAuth()
const route = useRoute()

const email = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)
const showPassword = ref(false)

const safeRedirect = (role: 'admin' | 'staff') => {
  const target = route.query.redirect
  const ok = typeof target === 'string' && target.startsWith('/') && !target.startsWith('//') && !target.includes('\\')

  if (!ok) return role === 'admin' ? '/system-admin' : '/staff'
  if (target.startsWith('/system-admin') && role !== 'admin') return '/staff'
  if (target.startsWith('/staff') && role !== 'admin' && role !== 'staff') return '/staff'

  return target
}

const submit = async () => {
  error.value = ''
  busy.value = true

  try {
    const person = await login({ email: email.value, password: password.value })
    await navigateTo(safeRedirect(person.role))
  } catch (e: any) {
    error.value = e?.data?.statusMessage || e?.statusMessage || 'Could not log in. Please try again.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="scroll-gradient-bg relative isolate min-h-screen overflow-x-hidden text-[#123458]">
    <div aria-hidden="true" class="scroll-gradient-layer pointer-events-none fixed inset-0 z-0" />

    <!-- NIOGABAY BRAND -->
    <header class="relative z-10 flex justify-center px-5 pt-8 pb-0">
      <NuxtLink
        to="/"
        class="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-[#123458] transition hover:opacity-85"
      >
        <span class="flex h-8 w-8 items-center justify-center rounded-sm bg-[#123458] text-[#EDF7BD]">
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 3 2M3 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 3 2M12 3v7m0 0l-3-3m3 3l3-3" />
          </svg>
        </span>
        <span>Nio<span class="text-[#4E8D9C]">Gabay</span></span>
      </NuxtLink>
    </header>

    <!-- LOGIN SECTION -->
    <main class="relative z-10 flex items-center justify-center px-5 pt-8 pb-12">
      <!-- LOGIN CARD -->
      <div class="w-full max-w-md rounded-sm border border-[#123458]/20 bg-[#F7F2E8] p-7 shadow-lg sm:p-8">
        <!-- BACK BUTTON -->
        <NuxtLink
          to="/"
          class="mb-6 inline-flex items-center gap-2 rounded-sm border border-[#123458]/20 bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#123458] shadow-xs transition hover:border-[#123458]/40 hover:bg-[#EDF7BD]/50"
        >
          <ArrowLeft :size="15" />
          Back to Home
        </NuxtLink>

        <!-- HEADER -->
        <div class="mb-7">
          <h1 class="text-3xl font-extrabold tracking-tight text-[#123458]">
            Welcome Back
          </h1>
          <p class="mt-1.5 text-sm text-[#4E8D9C]">
            Sign in to access the NioGabay monitoring system.
          </p>
        </div>

        <!-- ERROR MESSAGE -->
        <div
          v-if="error"
          role="alert"
          class="mb-5 rounded-sm border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {{ error }}
        </div>

        <!-- LOGIN FORM -->
        <form @submit.prevent="submit" class="grid gap-5">
          <!-- EMAIL -->
          <div>
            <label
              for="email"
              class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#123458]"
            >
              Email Address
            </label>
            <div class="relative">
              <Mail
                :size="18"
                class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#4E8D9C]"
              />
              <input
                id="email"
                v-model="email"
                type="email"
                required
                autocomplete="email"
                placeholder="Enter your email"
                class="w-full rounded-sm border border-[#123458]/25 bg-white py-2.5 pr-4 pl-10 text-sm text-[#123458] placeholder-[#123458]/40 transition focus:border-[#123458] focus:outline-none focus:ring-2 focus:ring-[#4E8D9C]/30"
              >
            </div>
          </div>

          <!-- PASSWORD -->
          <div>
            <label
              for="password"
              class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#123458]"
            >
              Password
            </label>
            <div class="relative">
              <Lock
                :size="18"
                class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#4E8D9C]"
              />
              <input
                id="password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                required
                autocomplete="current-password"
                placeholder="Enter your password"
                class="w-full rounded-sm border border-[#123458]/25 bg-white py-2.5 pr-11 pl-10 text-sm text-[#123458] placeholder-[#123458]/40 transition focus:border-[#123458] focus:outline-none focus:ring-2 focus:ring-[#4E8D9C]/30"
              >
              <button
                type="button"
                :aria-label="showPassword ? 'Hide password' : 'Show password'"
                class="absolute top-1/2 right-3 -translate-y-1/2 text-[#4E8D9C] transition hover:text-[#123458]"
                @click="showPassword = !showPassword"
              >
                <EyeOff v-if="showPassword" :size="18" />
                <Eye v-else :size="18" />
              </button>
            </div>
          </div>

          <!-- SUBMIT -->
          <button
            type="submit"
            :disabled="busy"
            class="mt-1 w-full cursor-pointer rounded-sm bg-[#123458] px-5 py-3 text-sm font-bold uppercase tracking-wider text-[#EDF7BD] shadow-sm transition hover:bg-[#194572] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {{ busy ? 'Signing in...' : 'Sign In' }}
          </button>
        </form>
      </div>
    </main>
  </div>
</template>

<style scoped>
.scroll-gradient-bg {
  background-color: #DED6C9;
  background-image: linear-gradient(180deg, #e8f3f5 0%, #eaf6ed 50%, #DED6C9 100%);
}

.scroll-gradient-layer {
  background-image: linear-gradient(
    180deg,
    #e8f3f5 0%,
    #eaf6ed 35%,
    #f6fbe0 70%,
    #DED6C9 100%
  );
  background-size: 100% 300%;
  background-position: 0% 0%;
}

@supports (animation-timeline: scroll()) {
  .scroll-gradient-layer {
    animation: gradient-scroll linear both;
    animation-timeline: scroll(root);
  }
}

@keyframes gradient-scroll {
  from {
    background-position: 0% 0%;
  }
  to {
    background-position: 0% 100%;
  }
}
</style>