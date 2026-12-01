/**
 * Answers the Visual Editor's A11y tab. Only draft builds load it, since the editor previews
 * those, and axe-core itself loads only when an editor runs a check. Started after hydration
 * because a generated page gets its `?_storyblok=` query back only then.
 */
export default defineNuxtPlugin(() => {
  if (useStoryblokVersion() !== 'draft') {
    return
  }
  onNuxtReady(async () => {
    const { createAccessibilityChecker } = await import('@storyblok/accessibility-checker')
    createAccessibilityChecker().enable()
  })
})
