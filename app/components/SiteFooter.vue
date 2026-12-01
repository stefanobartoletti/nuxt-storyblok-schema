<template>
  <footer class="mt-auto border-t border-line">
    <div class="container-page grid gap-6 py-12 md:grid-cols-12 md:gap-10">
      <span class="font-display text-2xl tracking-display md:col-span-4">{{ settings?.site_title }}</span>

      <ul v-if="settings?.footer_nav?.length" class="flex flex-wrap gap-x-6 gap-y-2 md:col-span-8">
        <li v-for="link in settings.footer_nav" :key="link._uid">
          <NavLink :nav-link="link" class="text-muted transition-colors hover:text-ink" />
        </li>
      </ul>
    </div>
  </footer>
</template>

<script setup lang="ts">
const { settings } = await useSettings()
</script>
