<template>
  <NuxtLayout>
    <main class="container-page flex flex-1 flex-col justify-center py-24">
      <p class="font-display text-[clamp(6rem,20vw,14rem)] leading-none tracking-display text-accent">
        {{ error?.status }}
      </p>
      <p class="mt-6 max-w-xl font-serif text-xl leading-relaxed text-muted md:text-2xl">{{ error?.message }}</p>
      <div class="mt-10">
        <button type="button" class="btn btn-solid" @click="clearError({ redirect: '/' })">
          Go to the homepage
        </button>
      </div>
    </main>
  </NuxtLayout>
</template>

<script setup lang="ts">
const error = useError()
</script>
