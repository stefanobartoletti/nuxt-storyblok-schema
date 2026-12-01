<template>
  <section v-editable="blok" class="border-b border-line last:border-b-0">
    <div class="container-page pt-20 pb-16 md:pt-32 md:pb-24">
      <h1 class="max-w-[14ch] font-display text-[clamp(3.25rem,9.5vw,8rem)] leading-display tracking-display text-balance">
        {{ blok.title }}
      </h1>
      <p v-if="blok.text" class="mt-8 max-w-2xl font-serif text-xl leading-relaxed text-muted md:text-2xl md:leading-relaxed">
        {{ blok.text }}
      </p>
      <div v-if="blok.buttons?.length" class="mt-10 flex flex-wrap gap-3">
        <ButtonLink v-for="button in blok.buttons" :key="button._uid" :button="button" />
      </div>
    </div>
  </section>
</template>

<script lang="ts" setup>
defineProps<{
  blok: Content<'section-hero'>
}>()
</script>
