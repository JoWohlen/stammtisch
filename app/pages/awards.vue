<script setup lang="ts">
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { AWARD_ANSICHT_KEYS as keys, AWARD_ANSICHTEN, isAwardAnsicht, type AwardAnsicht } from '@/lib/award-ansichten'

useHead({ title: 'Awards · Stammtisch-Tracker' })

/** Übersicht and Verlauf as tabs that can be swiped, like the categories on /analyse */
const ansicht = ref<AwardAnsicht>('uebersicht')
const aktiv = computed(() => AWARD_ANSICHTEN.find(a => a.key === ansicht.value)!)
const prev = computed(() => AWARD_ANSICHTEN[keys.indexOf(ansicht.value) - 1] ?? null)
const next = computed(() => AWARD_ANSICHTEN[keys.indexOf(ansicht.value) + 1] ?? null)
/** slide direction of the last switch, for the transition */
const dir = ref<'next' | 'prev'>('next')
const content = ref<HTMLElement | null>(null)

// ?ansicht=… keeps the tab on reload and in shared links (read after hydration, the prerendered page shows the first)
const route = useRoute()
const router = useRouter()
onMounted(() => {
  const q = route.query.ansicht
  if (isAwardAnsicht(q)) ansicht.value = q
})

function show(a: AwardAnsicht) {
  if (a === ansicht.value) return false
  dir.value = keys.indexOf(a) > keys.indexOf(ansicht.value) ? 'next' : 'prev'
  ansicht.value = a
  window.scrollTo({ top: 0, behavior: 'smooth' })
  return true
}

function select(a: AwardAnsicht) {
  if (show(a)) router.replace({ query: { ...route.query, ansicht: a === keys[0] ? undefined : a }, hash: '' })
}

// links from the app menu change only the query (and hash), the page stays mounted
watch(() => route.query.ansicht, (q) => {
  if (!route.path.startsWith('/awards')) return // leaving the page
  show(isAwardAnsicht(q) ? q : keys[0]!)
})

// swipe left → next tab, right → previous one (the timelines that scroll sideways are left alone)
useHorizontalSwipe((d) => {
  const a = keys[keys.indexOf(ansicht.value) + (d === 'left' ? 1 : -1)]
  if (a) select(a)
  else edgeBump(d, content.value)
})
</script>

<template>
  <AppPage title="Awards">
    <template #header>
      <Tabs
        :model-value="ansicht"
        class="mt-3"
        @update:model-value="select($event as AwardAnsicht)"
      >
        <!-- same folder tabs as on /analyse -->
        <TabsList
          class="grid h-auto w-full grid-cols-2 items-end gap-1 rounded-none border-b bg-transparent p-0 sm:flex sm:justify-start"
          aria-label="Ansicht"
        >
          <TabsTrigger
            v-for="a in AWARD_ANSICHTEN"
            :key="a.key"
            :value="a.key"
            class="-mb-px h-11 cursor-pointer gap-1.5 rounded-t-lg rounded-b-none border border-b-0 border-border bg-muted/60 px-2 text-base text-muted-foreground shadow-none transition-colors hover:bg-muted hover:text-foreground data-[state=active]:h-12 data-[state=active]:border-b data-[state=active]:border-b-background data-[state=active]:bg-background data-[state=active]:font-semibold data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:hover:bg-background data-[state=active]:hover:text-foreground sm:flex-none sm:px-5"
          >
            {{ a.label }}
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <p class="mt-1 text-sm text-muted-foreground">
        {{ aktiv.hint }}
      </p>
      <!-- phones: it can be swiped - the other tab with an arrow (also tappable) and a dot per tab -->
      <div class="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-sm sm:hidden">
        <button
          v-if="prev"
          type="button"
          class="flex min-w-0 items-center gap-0.5 justify-self-start text-muted-foreground"
          @click="select(prev.key)"
        >
          <ChevronLeft
            class="size-4 shrink-0 animate-[swipe-hint-left_1.6s_ease-in-out_infinite]"
            aria-hidden="true"
          />
          <span class="truncate">{{ prev.label }}</span>
        </button>
        <span v-else />
        <span
          class="flex items-center gap-1.5"
          aria-hidden="true"
        >
          <span
            v-for="a in AWARD_ANSICHTEN"
            :key="a.key"
            class="h-1.5 rounded-full transition-all duration-200"
            :class="a.key === ansicht ? 'w-4 bg-foreground' : 'w-1.5 bg-muted-foreground/40'"
          />
        </span>
        <button
          v-if="next"
          type="button"
          class="flex min-w-0 items-center gap-0.5 justify-self-end text-muted-foreground"
          @click="select(next.key)"
        >
          <span class="truncate">{{ next.label }}</span>
          <ChevronRight
            class="size-4 shrink-0 animate-[swipe-hint-right_1.6s_ease-in-out_infinite]"
            aria-hidden="true"
          />
        </button>
        <span v-else />
      </div>
      <p class="sr-only">
        Wischen wechselt die Ansicht.
      </p>
    </template>

    <Transition
      :name="`slide-${dir}`"
      mode="out-in"
    >
      <div
        :key="ansicht"
        ref="content"
      >
        <AwardsUebersicht v-if="ansicht === 'uebersicht'" />
        <AwardsVerlauf v-else />
      </div>
    </Transition>
  </AppPage>
</template>

<style scoped>
.slide-next-enter-active,
.slide-next-leave-active,
.slide-prev-enter-active,
.slide-prev-leave-active {
  transition: transform 180ms ease, opacity 180ms ease;
}
.slide-next-enter-from,
.slide-prev-leave-to {
  transform: translateX(2rem);
  opacity: 0;
}
.slide-next-leave-to,
.slide-prev-enter-from {
  transform: translateX(-2rem);
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .slide-next-enter-active,
  .slide-next-leave-active,
  .slide-prev-enter-active,
  .slide-prev-leave-active {
    transition: none;
  }
}
</style>
