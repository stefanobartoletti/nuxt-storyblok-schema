<template>
  <header class="border-b border-line">
    <nav class="container-page flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 py-5">
      <NuxtLink to="/" class="font-display text-2xl tracking-display">{{ settings?.site_title || 'Home' }}</NuxtLink>

      <ul v-if="settings?.header_nav?.length" class="flex flex-wrap gap-x-6 gap-y-1">
        <li v-for="link in settings.header_nav" :key="link._uid">
          <NavLink
            :nav-link="link"
            class="text-muted transition-colors hover:text-ink aria-[current=page]:text-ink aria-[current=page]:underline aria-[current=page]:decoration-accent aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8"
          />
        </li>
      </ul>
    </nav>
  </header>
</template>

<script setup lang="ts">
const { settings } = await useSettings()
</script>
