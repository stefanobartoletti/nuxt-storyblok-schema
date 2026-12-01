<template>
  <article v-editable="blok" class="container-page py-16 md:py-24">
    <header class="max-w-4xl">
      <time :datetime="blok.published_at" class="text-sm text-muted">{{ useFormatDate(blok.published_at) }}</time>
      <h1 class="mt-4 font-display text-[clamp(2.75rem,7vw,6rem)] leading-display tracking-display text-balance">
        {{ blok.title }}
      </h1>
      <p v-if="blok.summary" class="mt-6 max-w-2xl font-serif text-xl leading-relaxed text-muted md:text-2xl md:leading-relaxed">
        {{ blok.summary }}
      </p>
    </header>

    <NuxtImg
      v-if="blok.cover_image?.filename"
      :src="blok.cover_image.filename"
      :alt="blok.cover_image.alt || ''"
      width="1600"
      class="mt-12 aspect-video w-full rounded object-cover md:mt-16"
    />

    <div class="mt-12 md:mt-16 md:grid md:grid-cols-12">
      <div class="prose-editorial prose prose-lg max-w-[65ch] md:col-span-8 md:col-start-5">
        <StoryblokRichText :document="blok.content" :components="richtextComponents" />
      </div>
    </div>
  </article>
</template>

<script lang="ts" setup>
const props = defineProps<{
  blok: Content<'blog-post'>
}>()

useSeoMeta({
  title: () => props.blok.seo_title || props.blok.title,
  description: () => props.blok.seo_description || props.blok.summary,
  ogImage: () => props.blok.seo_image?.filename || props.blok.cover_image?.filename || undefined,
  ogType: 'article',
})
</script>
