<script setup lang="ts">
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { isTool, TOOL_KEYS as keys, TOOLS, type Tool } from '@/lib/tools'

useHead({ title: 'Tools · Stammtisch-Tracker' })

/** one tool per tab, can be swiped like the categories on /analyse */
const tool = ref<Tool>('kostenrechner')
const aktiv = computed(() => TOOLS.find(t => t.key === tool.value)!)
const prev = computed(() => TOOLS[keys.indexOf(tool.value) - 1] ?? null)
const next = computed(() => TOOLS[keys.indexOf(tool.value) + 1] ?? null)
/** slide direction of the last switch, for the transition */
const dir = ref<'next' | 'prev'>('next')
const content = ref<HTMLElement | null>(null)

// ?tool=… keeps the tab on reload and in shared links (read after hydration, the prerendered page shows the first)
const route = useRoute()
const router = useRouter()
onMounted(() => {
  const q = route.query.tool
  if (isTool(q)) tool.value = q
})

function show(t: Tool) {
  if (t === tool.value) return false
  dir.value = keys.indexOf(t) > keys.indexOf(tool.value) ? 'next' : 'prev'
  tool.value = t
  window.scrollTo({ top: 0, behavior: 'smooth' })
  return true
}

function select(t: Tool) {
  if (show(t)) router.replace({ query: { ...route.query, tool: t === keys[0] ? undefined : t } })
}

// links from the app menu change only the query, the page stays mounted
watch(() => route.query.tool, (q) => {
  if (!route.path.startsWith('/tools')) return // leaving the page
  show(isTool(q) ? q : keys[0]!)
})

// swipe left → next tab, right → previous one (swipes that start in an input are left alone)
useHorizontalSwipe((d) => {
  const t = keys[keys.indexOf(tool.value) + (d === 'left' ? 1 : -1)]
  if (t) select(t)
  else edgeBump(d, content.value)
})
</script>

<template>
  <AppPage title="Tools">
    <template #header>
      <Tabs
        :model-value="tool"
        class="mt-3"
        @update:model-value="select($event as Tool)"
      >
        <!-- same folder tabs as on /analyse -->
        <TabsList
          class="grid h-auto w-full grid-cols-2 items-end gap-1 rounded-none border-b bg-transparent p-0 sm:flex sm:justify-start"
          aria-label="Tool"
        >
          <TabsTrigger
            v-for="t in TOOLS"
            :key="t.key"
            :value="t.key"
            class="-mb-px h-11 cursor-pointer gap-1.5 rounded-t-lg rounded-b-none border border-b-0 border-border bg-muted/60 px-2 text-base text-muted-foreground shadow-none transition-colors hover:bg-muted hover:text-foreground data-[state=active]:h-12 data-[state=active]:border-b data-[state=active]:border-b-background data-[state=active]:bg-background data-[state=active]:font-semibold data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:hover:bg-background data-[state=active]:hover:text-foreground sm:flex-none sm:px-5"
          >
            {{ t.label }}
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
            v-for="t in TOOLS"
            :key="t.key"
            class="h-1.5 rounded-full transition-all duration-200"
            :class="t.key === tool ? 'w-4 bg-foreground' : 'w-1.5 bg-muted-foreground/40'"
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
        Wischen wechselt das Tool.
      </p>
    </template>

    <div ref="content">
      <Transition
        :name="`slide-${dir}`"
        mode="out-in"
      >
        <!-- what was typed in or drawn is still there after switching back -->
        <KeepAlive>
          <ToolsKostenrechner v-if="tool === 'kostenrechner'" />
          <ToolsAuslosung v-else />
        </KeepAlive>
      </Transition>
    </div>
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
