<template>
  <section v-editable="blok" class="border-b border-line last:border-b-0">
    <div class="container-page grid gap-10 py-16 md:grid-cols-12 md:py-24">
      <h2 v-if="blok.title" class="font-display text-[clamp(2.25rem,4.5vw,3.5rem)] leading-display tracking-display text-balance md:col-span-4">
        {{ blok.title }}
      </h2>
      <div class="md:col-span-8 md:col-start-5">
        <ul v-if="posts.length" class="divide-y divide-line border-y border-line">
          <li v-for="post in posts" :key="post.uuid">
            <BlogPostCard :post="post" />
          </li>
        </ul>
        <p v-else class="font-serif text-lg text-muted">
          No posts yet. Blog posts you create in Storyblok are listed here.
        </p>
        <div v-if="blok.buttons?.length" class="mt-10 flex flex-wrap gap-3">
          <ButtonLink v-for="button in blok.buttons" :key="button._uid" :button="button" />
        </div>
      </div>
    </div>
  </section>
</template>

<script lang="ts" setup>
const props = defineProps<{
  blok: Content<'section-latest-posts'>
}>()

const storyblokApi = useStoryblokApi()
const version = useStoryblokVersion()

// Unique key per section
const { data: posts } = await useAsyncData(
  `latest-posts-${props.blok._uid}`,
  async () => {
    const { data } = await storyblokApi.get('cdn/stories', {
      version,
      content_type: CONTENT_TYPES.blogPost,
      sort_by: 'content.published_at:desc',
      per_page: Number(props.blok.limit) || 100,
      // Skip the rich text body
      excluding_fields: 'content',
    })
    return data.stories as Story<Content<'blog-post'>>[]
  },
  {
    default: () => [],
  },
)
</script>
