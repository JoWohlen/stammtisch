<script setup lang="ts">
import type { Component } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { Award, Beer, Calculator, CalendarDays, ChartLine, ChevronDown, Dices, History, House, MapPin, Menu, Milestone, Moon, QrCode, ScrollText, Search, Sparkles, Star, Store, Users, Wrench, X } from '@lucide/vue'
import { onClickOutside, onKeyStroke, useColorMode, useEventListener } from '@vueuse/core'
import { awardAnsichtRoute } from '@/lib/award-ansichten'
import { APP_VERSION } from '@/lib/changelog'
import { isKategorie, KATEGORIE_KEYS, KATEGORIEN, kategorieRoute, type Kategorie } from '@/lib/analyse-kategorien'
import { ICON_COLOR } from '@/lib/icon-colors'
import { byDate } from '@/lib/stats'
import { isTool, TOOL_KEYS, toolRoute, TOOLS, type Tool } from '@/lib/tools'

const { participants, visits } = useStammtisch()
/** members in the usual order, Stammtische oldest first */
const memberPaths = participants.map(p => `/teilnehmer/${p.slug}`)
const visitPaths = byDate(visits).map(v => `/brauhaus/${v.slug}?besuch=${v.nr}`)
const rememberOrder = useBrowseList()

const route = useRoute()

/** a section inside a page, folded out under its menu entry */
interface SubEntry { key: string, label: string, to: RouteLocationRaw, icon: Component, color: string, current: () => boolean }

/** icons of the Analyse sections, in the colours used for these things across the app */
const KATEGORIE_ICON: Record<Kategorie, { icon: Component, color: string }> = {
  bewertungen: { icon: Star, color: ICON_COLOR.bewertung },
  termine: { icon: CalendarDays, color: ICON_COLOR.termine },
  bier: { icon: Beer, color: ICON_COLOR.bier },
  orte: { icon: MapPin, color: ICON_COLOR.orte },
}
const aktiveKategorie = computed(() => (isKategorie(route.query.kategorie) ? route.query.kategorie : KATEGORIE_KEYS[0]))
const analyseSub: SubEntry[] = KATEGORIEN.map(k => ({
  key: k.key,
  label: k.label,
  to: kategorieRoute(k.key),
  ...KATEGORIE_ICON[k.key],
  current: () => route.path.startsWith('/analyse') && aktiveKategorie.value === k.key,
}))
/** the two sections of the Awards page's Übersicht (ids as in components/awards/Uebersicht.vue), and its Verlauf tab */
const awardsSub: SubEntry[] = [
  { key: 'brauhaeuser', label: 'Brauhäuser', icon: Store, color: ICON_COLOR.orte },
  { key: 'mitglieder', label: 'Mitglieder', icon: Users, color: ICON_COLOR.personen },
].map<SubEntry>(a => ({
  ...a,
  to: `/awards#${a.key}`,
  current: () => route.path.startsWith('/awards') && !route.query.ansicht && route.hash === `#${a.key}`,
})).concat({
  key: 'verlauf',
  label: 'Verlauf',
  to: awardAnsichtRoute('verlauf'),
  icon: History,
  color: 'text-yellow-500',
  current: () => route.path.startsWith('/awards') && route.query.ansicht === 'verlauf',
})

const TOOL_ICON: Record<Tool, { icon: Component, color: string }> = {
  kostenrechner: { icon: Calculator, color: ICON_COLOR.geld },
  auslosung: { icon: Dices, color: ICON_COLOR.personen },
}
const aktivesTool = computed(() => (isTool(route.query.tool) ? route.query.tool : TOOL_KEYS[0]))
const toolsSub: SubEntry[] = TOOLS.map(t => ({
  key: t.key,
  label: t.label,
  to: toolRoute(t.key),
  ...TOOL_ICON[t.key],
  current: () => route.path.startsWith('/tools') && aktivesTool.value === t.key,
}))

/** '/' only matches itself, every other path also the pages below it */
const onPath = (path: string) => () => path === '/' ? route.path === '/' : route.path.startsWith(path)

interface Entry {
  key: string
  label: string
  to: RouteLocationRaw
  icon: Component
  color: string
  current: () => boolean
  /** pages to swipe through from there, in this order */
  browse?: string[]
  /** sections, folded out under the entry */
  sub?: SubEntry[]
  /** small text on the right */
  note?: string
}

/** the menu, grouped by what the entries are for, with a line between the groups; their labels are only for screen readers (the Suche sits in the bar itself) */
const groups: { label?: string, entries: Entry[] }[] = [
  {
    entries: [
      { key: 'uebersicht', to: '/', label: 'Übersicht', icon: House, color: 'text-sky-500', current: onPath('/') },
    ],
  },
  {
    label: 'Stammtisch',
    entries: [
      // straight to the first Stammtisch / the first member; swiping there goes on in this order
      { key: 'stammtische', to: visitPaths[0]!, label: 'Stammtische', icon: Beer, color: ICON_COLOR.bier, current: onPath('/brauhaus/'), browse: visitPaths },
      { key: 'mitglieder', to: memberPaths[0]!, label: 'Mitglieder', icon: Users, color: ICON_COLOR.personen, current: onPath('/teilnehmer/'), browse: memberPaths },
      { key: 'timeline', to: '/timeline', label: 'Timeline', icon: Milestone, color: 'text-teal-500', current: onPath('/timeline') },
      { key: 'satzung', to: '/satzung', label: 'Satzung', icon: ScrollText, color: 'text-orange-500', current: onPath('/satzung') },
    ],
  },
  {
    label: 'Auswertung',
    entries: [
      { key: 'analyse', to: '/analyse', label: 'Analyse', icon: ChartLine, color: 'text-indigo-500 dark:text-indigo-400', current: onPath('/analyse'), sub: analyseSub },
      { key: 'awards', to: '/awards', label: 'Awards', icon: Award, color: 'text-yellow-500', current: onPath('/awards'), sub: awardsSub },
    ],
  },
  {
    label: 'Tools',
    entries: [
      { key: 'tools', to: '/tools', label: 'Tools', icon: Wrench, color: 'text-rose-500', current: onPath('/tools'), sub: toolsSub },
    ],
  },
  {
    // the Nachtmodus switch follows below these
    label: 'App',
    entries: [
      { key: 'teilen', to: '/teilen', label: 'Teilen', icon: QrCode, color: 'text-foreground dark:text-white', current: onPath('/teilen') },
      { key: 'changelog', to: '/changelog', label: 'Changelog', icon: Sparkles, color: 'text-fuchsia-500', current: onPath('/changelog'), note: `v${APP_VERSION}` },
    ],
  },
]
const onSuche = computed(onPath('/suche'))

const open = ref(false)
/** the entry (its `key`) whose sections are folded out, at most one */
const subOpen = ref<string | null>(null)
const root = useTemplateRef<HTMLElement>('root')
const bar = useTemplateRef<HTMLElement>('bar')

/** the bar slides away while scrolling down and comes back on scrolling up (or near the top) */
const BAR_H = 56
const SCROLL_STEP = 8
const hidden = ref(false)
let lastY = 0
useEventListener(import.meta.client ? window : null, 'scroll', () => {
  const y = window.scrollY
  if (open.value || y < BAR_H) {
    hidden.value = false
    lastY = y
    return
  }
  if (Math.abs(y - lastY) < SCROLL_STEP) return
  hidden.value = y > lastY
  lastY = y
}, { passive: true })
// sticky things below the bar (e.g. the Timeline's year) move up with it
watch(hidden, h => document.documentElement.style.setProperty('--app-header-h', h ? '0px' : `${BAR_H}px`))

const close = () => {
  open.value = false
}
const toggle = () => {
  if (open.value) return close()
  // on a page with sections they are shown right away
  subOpen.value = groups.flatMap(g => g.entries).find(e => e.sub && e.current())?.key ?? null
  open.value = true
}

onClickOutside(root, close)
onKeyStroke('Escape', close)

// fullPath: the Analyse sections only change the query
watch(() => route.fullPath, () => {
  close()
  hidden.value = false
})
// 'auto' follows the OS until the switch is flipped once
const mode = useColorMode({ storageKey: 'stammtisch-theme' })
const nightMode = computed({
  get: () => mode.state.value === 'dark',
  set: (v: boolean) => (mode.value = v ? 'dark' : 'light'),
})

/** changing a setting keeps the menu open, so several can be changed in a row */
const toggleNightMode = () => {
  nightMode.value = !nightMode.value
}
</script>

<template>
  <!-- open menu: the page behind is dimmed (the header stays clear); a click on it closes the menu via onClickOutside -->
  <Teleport to="body">
    <div
      class="fixed inset-0 z-40 bg-black/40 transition-opacity duration-200 dark:bg-black/65"
      :class="open ? 'opacity-100' : 'pointer-events-none opacity-0'"
      aria-hidden="true"
    />
  </Teleport>
  <!-- the birds' own layer (above the bar and its blur) slides with the bar, so sitting birds
       disappear with it and come back with it; h-14 + the bar's 1px border = the bar's height -->
  <div
    class="pointer-events-none fixed inset-x-0 top-0 z-[51] h-14 transition-transform duration-200 ease-[cubic-bezier(0.5,1,0.89,1)]"
    :class="hidden ? '-translate-y-[calc(100%+1px)]' : ''"
    aria-hidden="true"
  >
    <div class="relative mx-auto h-full max-w-6xl">
      <SittichEasterEgg
        :bar="bar"
        :bar-hidden="hidden"
        :menu-open="open"
      />
    </div>
  </div>
  <!-- frosted glass (backdrop-blur) from sm up only: on phones it is redone on every scrolled frame,
       which older ones can't keep up with, so there the bar is just nearly opaque -->
  <header
    ref="root"
    data-app-bar
    class="sticky top-0 z-50 border-b bg-background/95 transition-transform duration-200 ease-[cubic-bezier(0.5,1,0.89,1)] sm:bg-background/85 sm:backdrop-blur sm:supports-[backdrop-filter]:bg-background/70"
    :class="hidden ? '-translate-y-full' : ''"
    @focusin="hidden = false"
  >
    <div
      ref="bar"
      class="relative mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6"
    >
      <NuxtLink
        to="/"
        class="flex items-center gap-2 font-semibold tracking-tight"
      >
        <span class="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
          <Beer
            class="size-4"
            aria-hidden="true"
          />
        </span>
        Stammtisch
      </NuxtLink>

      <!-- data-bar-actions: the Sittich lands left of it (lib/sittich/engine.ts) -->
      <div
        data-bar-actions
        class="flex items-center gap-2"
      >
        <NuxtLink
          to="/suche"
          class="grid size-9 place-items-center rounded-md border shadow-xs transition-colors hover:bg-accent"
          :class="onSuche ? 'bg-accent' : 'bg-background'"
          :aria-current="onSuche ? 'page' : undefined"
          aria-label="Suche"
          title="Suche"
          @click="close"
        >
          <Search
            class="size-4"
            aria-hidden="true"
          />
        </NuxtLink>
        <button
          type="button"
          class="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium shadow-xs transition-colors hover:bg-accent"
          :class="open ? 'bg-accent' : 'bg-background'"
          :aria-expanded="open"
          aria-controls="app-menu-panel"
          @click="toggle"
        >
          <span class="relative size-4">
            <Menu
              class="absolute inset-0 size-4 transition duration-200"
              :class="open ? 'scale-50 rotate-90 opacity-0' : ''"
              aria-hidden="true"
            />
            <X
              class="absolute inset-0 size-4 transition duration-200"
              :class="open ? '' : 'scale-50 -rotate-90 opacity-0'"
              aria-hidden="true"
            />
          </span>
          Menü
        </button>
      </div>

      <!-- fold-out: grid-rows 0fr → 1fr animates to the content's natural height -->
      <div
        id="app-menu-panel"
        class="absolute top-full right-4 left-4 mt-2 grid transition-all duration-200 ease-out sm:left-auto sm:right-6 sm:w-64"
        :class="open ? 'grid-rows-[1fr] opacity-100' : 'pointer-events-none -translate-y-1 grid-rows-[0fr] opacity-0'"
        :inert="!open"
      >
        <div class="overflow-hidden rounded-xl shadow-lg">
          <!-- scrolls itself on small screens: it hangs on the sticky bar, so the page can't scroll it -->
          <nav
            class="flex max-h-[calc(100dvh-5rem)] flex-col gap-0.5 overflow-y-auto overscroll-contain rounded-xl border bg-popover p-1.5 text-popover-foreground"
            aria-label="Hauptmenü"
          >
            <div
              v-for="(group, gi) in groups"
              :key="gi"
              class="flex flex-col gap-0.5"
              :role="group.label ? 'group' : undefined"
              :aria-label="group.label"
            >
              <div
                v-if="gi > 0"
                class="mx-2 my-1 h-px bg-border"
                aria-hidden="true"
              />
              <template
                v-for="e in group.entries"
                :key="e.key"
              >
                <!-- entry with sections: the label opens the page, the chevron folds the sections -->
                <template v-if="e.sub">
                  <div
                    class="flex items-center rounded-md text-sm transition-colors"
                    :class="e.current() ? 'bg-accent font-medium text-accent-foreground' : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'"
                  >
                    <NuxtLink
                      :to="e.to"
                      class="flex flex-1 items-center gap-3 py-2 pl-3"
                    >
                      <component
                        :is="e.icon"
                        class="size-4"
                        :class="e.color"
                        aria-hidden="true"
                      />
                      {{ e.label }}
                    </NuxtLink>
                    <button
                      type="button"
                      class="grid h-9 w-10 place-items-center rounded-md"
                      :aria-expanded="subOpen === e.key"
                      :aria-controls="`app-menu-sub-${e.key}`"
                      :aria-label="`${e.label}: Bereiche ${subOpen === e.key ? 'zuklappen' : 'aufklappen'}`"
                      @click="subOpen = subOpen === e.key ? null : e.key"
                    >
                      <ChevronDown
                        class="size-4 transition-transform duration-200"
                        :class="subOpen === e.key ? 'rotate-180' : ''"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                  <div
                    :id="`app-menu-sub-${e.key}`"
                    class="grid transition-all duration-200 ease-out"
                    :class="subOpen === e.key ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'"
                    :inert="subOpen !== e.key"
                  >
                    <div class="flex flex-col gap-0.5 overflow-hidden">
                      <NuxtLink
                        v-for="k in e.sub"
                        :key="k.key"
                        :to="k.to"
                        class="flex items-center gap-2.5 rounded-md py-1.5 pr-3 pl-10 text-sm transition-colors"
                        :class="k.current() ? 'font-medium text-foreground' : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'"
                        :aria-current="k.current() ? 'page' : undefined"
                        @click="close"
                      >
                        <component
                          :is="k.icon"
                          class="size-3.5"
                          :class="k.color"
                          aria-hidden="true"
                        />
                        {{ k.label }}
                      </NuxtLink>
                    </div>
                  </div>
                </template>
                <NuxtLink
                  v-else
                  :to="e.to"
                  class="flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors"
                  :class="e.current() ? 'bg-accent font-medium text-accent-foreground' : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'"
                  :aria-current="e.current() ? 'page' : undefined"
                  @click="e.browse && rememberOrder(e.browse)"
                >
                  <component
                    :is="e.icon"
                    class="size-4"
                    :class="e.color"
                    aria-hidden="true"
                  />
                  {{ e.label }}
                  <span
                    v-if="e.note"
                    class="ml-auto text-xs font-normal text-muted-foreground tabular-nums"
                  >{{ e.note }}</span>
                </NuxtLink>
              </template>
            </div>

            <div class="flex items-center gap-3 px-3 py-2 text-sm text-muted-foreground">
              <Moon
                class="size-4 text-indigo-500 dark:text-indigo-400"
                aria-hidden="true"
              />
              <span id="nightmode-label">Nachtmodus</span>
              <!-- theme is only known in the browser; avoids a hydration mismatch -->
              <ClientOnly>
                <button
                  type="button"
                  role="switch"
                  aria-labelledby="nightmode-label"
                  :aria-checked="nightMode"
                  class="relative ml-auto h-5 w-9 shrink-0 rounded-full transition-colors"
                  :class="nightMode ? 'bg-primary' : 'bg-input'"
                  @click="toggleNightMode"
                >
                  <span
                    class="absolute top-0.5 left-0.5 size-4 rounded-full bg-background shadow-sm transition-transform duration-200"
                    :class="nightMode ? 'translate-x-4' : ''"
                  />
                </button>
              </ClientOnly>
            </div>
          </nav>
        </div>
      </div>
    </div>
  </header>
</template>
