<template>
  <NuxtLink
    v-editable="button"
    :to="resolveLink(button.link)"
    :target="button.link?.target || undefined"
    :rel="button.link?.linktype === 'url' ? 'noopener noreferrer' : undefined"
    class="btn"
    :class="button.variant === 'outline' ? 'btn-outline' : 'btn-solid'"
  >
    {{ button.label }}
  </NuxtLink>
</template>

<script lang="ts" setup>
defineProps<{
  button: Content<'button'>
}>()
</script>
