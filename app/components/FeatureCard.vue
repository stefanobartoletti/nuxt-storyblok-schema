<template>
  <div v-editable="card" class="flex flex-col">
    <NuxtImg
      v-if="card.image?.filename"
      :src="card.image.filename"
      :alt="card.image.alt || ''"
      width="600"
      loading="lazy"
      class="mb-5 aspect-4/3 w-full rounded object-cover"
    />
    <h3 v-if="card.title" class="font-display text-[1.75rem] leading-display tracking-display">{{ card.title }}</h3>
    <p v-if="card.text" class="mt-2 font-serif text-[1.0625rem] leading-relaxed text-muted">{{ card.text }}</p>
    <div v-if="card.buttons?.length" class="mt-auto flex flex-wrap gap-2 pt-5">
      <ButtonLink v-for="button in card.buttons" :key="button._uid" :button="button" />
    </div>
  </div>
</template>

<script lang="ts" setup>
defineProps<{
  card: Content<'card'>
}>()
</script>
