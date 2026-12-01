<template>
  <NuxtLink :to="`/${post.full_slug}`" class="group block">
    <article class="grid gap-5 py-8 sm:grid-cols-[1fr_10rem] sm:gap-10">
      <div>
        <time v-if="post.content.published_at" :datetime="post.content.published_at" class="text-sm text-muted">
          {{ useFormatDate(post.content.published_at) }}
        </time>
        <h3 class="mt-2 font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-display tracking-display text-balance transition-colors group-hover:text-accent">
          {{ post.content.title }}
        </h3>
        <p v-if="post.content.summary" class="mt-2 max-w-[60ch] font-serif text-[1.0625rem] leading-relaxed text-muted">
          {{ post.content.summary }}
        </p>
      </div>
      <NuxtImg
        v-if="post.content.cover_image?.filename"
        :src="post.content.cover_image.filename"
        :alt="post.content.cover_image.alt || ''"
        width="320"
        loading="lazy"
        class="row-start-1 aspect-4/3 w-full rounded object-cover sm:col-start-2"
      />
    </article>
  </NuxtLink>
</template>

<script lang="ts" setup>
defineProps<{
  post: Story<Content<'blog-post'>>
}>()
</script>
