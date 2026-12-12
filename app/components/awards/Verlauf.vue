<script setup lang="ts">
/** the Awards page's second tab: who held which award after every Stammtisch */
import { ChevronDown, Info, Store, Users } from '@lucide/vue'
import type { Component } from 'vue'
import type { AwardHistoryResult, Reign } from '@/lib/award-history'
import { awardDef, type AwardScope } from '@/lib/awards'
import { formatDate, formatNumber } from '@/lib/format'
import { memberColor } from '@/lib/members'
import { TONE_COLOR } from '@/lib/score-color'

const { getAwardHistory, participants } = useStammtisch()

/**
 * Replaying every award rule for every evening takes a moment, so it runs once while the page is
 * prerendered and travels in the payload (icons are looked up again by type, they don't serialise).
 */
const history = useState<Omit<AwardHistoryResult, 'awards'> & { awards: { type: string, reigns: Reign[] }[] }>(
  'award-history',
  () => {
    const h = getAwardHistory()
    return { steps: h.steps, awards: h.awards.map(a => ({ type: a.def.type, reigns: a.reigns })) }
  },
)
const steps = computed(() => history.value.steps)
const N = computed(() => steps.value.length)

const SECTIONS: { scope: AwardScope, id: string, icon: Component, title: string, description: string }[] = [
  { scope: 'mitglied', id: 'mitglieder', icon: Users, title: 'Mitglieder-Awards', description: 'Ein Kästchen pro Stammtisch. Farbig = hatte den Award.' },
  { scope: 'brauhaus', id: 'brauhaeuser', icon: Store, title: 'Brauhaus-Awards', description: 'Ein Kästchen pro Stammtisch. Farbig = hielt den Rekord.' },
]
const sections = computed(() => SECTIONS.map(s => ({
  ...s,
  // awards that were never handed out have nothing to draw
  awards: history.value.awards
    .map(a => ({ ...a, def: awardDef(a.type) }))
    .filter(a => a.def.scope === s.scope && a.reigns.length),
})))

/** the timelines are drawn this wide, so that about two years fill the visible part */
const YEARS_PER_VIEW = 2
const trackWidth = computed(() => {
  const first = steps.value[0]?.date
  const last = steps.value.at(-1)?.date
  if (!first || !last) return '100%'
  const years = (Date.parse(last) - Date.parse(first)) / (365.25 * 24 * 60 * 60 * 1000)
  return `${Math.max(100, (years / YEARS_PER_VIEW) * 100)}%`
})

// every timeline scrolls on its own; all start at the newest evenings
onMounted(() => {
  for (const el of document.querySelectorAll<HTMLElement>('[data-timeline]')) el.scrollLeft = el.scrollWidth
})

/**
 * With a mouse a timeline can be dragged sideways (touch scrolls natively). A drag doesn't count
 * as a click, so it doesn't fold the list open or shut.
 */
let drag: { el: HTMLElement, x: number, left: number, moved: boolean } | null = null
let dragged = false
const DRAG_PX = 4
const dragStart = (e: PointerEvent) => {
  if (e.pointerType !== 'mouse' || e.button !== 0) return
  const el = e.currentTarget as HTMLElement
  drag = { el, x: e.clientX, left: el.scrollLeft, moved: false }
  dragged = false
}
const dragMove = (e: PointerEvent) => {
  if (!drag) return
  const dx = e.clientX - drag.x
  if (!drag.moved && Math.abs(dx) < DRAG_PX) return
  if (!drag.moved) drag.el.setPointerCapture(e.pointerId)
  drag.moved = true
  drag.el.scrollLeft = drag.left - dx
}
const dragEnd = () => {
  dragged = !!drag?.moved
  drag = null
}
const clickTimeline = (type: string) => {
  if (dragged) {
    dragged = false
    return
  }
  toggle(type)
}

const ongoing = (r: Reign) => r.until >= N.value
const fromDate = (r: Reign) => steps.value[r.from]!.date
const untilLabel = (r: Reign) => (ongoing(r) ? 'heute' : formatDate(steps.value[r.until]!.date))
const span = (r: Reign) => {
  const n = r.until - r.from
  return n === 1 ? '1 Stammtisch' : `${formatNumber(n)} Stammtische`
}
const barTitle = (r: Reign) => [
  r.date ? `${r.title} (${formatDate(r.date)})` : r.title,
  `${formatDate(fromDate(r))} – ${untilLabel(r)} · ${span(r)}`,
  r.detail,
].filter(Boolean).join('\n')

/** who holds it now, for the row's caption */
const current = (reigns: Reign[]) => reigns.filter(ongoing).map(r => r.title)

/** tap a member in the legend: only their rows stay in full colour */
const focus = ref<string | null>(null)
const members = participants.map(p => p.name)

/** per member: how many Stammtische they held member awards, summed over all titles */
const totals = computed(() => {
  const t = new Map(members.map(m => [m, 0]))
  for (const a of history.value.awards) {
    for (const r of a.reigns) if (r.member) t.set(r.member, (t.get(r.member) ?? 0) + r.until - r.from)
  }
  return t
})

/**
 * drawn like the Anwesenheit grid on /analyse: one row per holder, one block per Stammtisch,
 * coloured while they held the award. Members in the usual order, Brauhäuser in the order they first won it
 * (several record evenings in the same Brauhaus share its row).
 */
const holderRows = (reigns: Reign[], scope: AwardScope, tone: string) => {
  const names = scope === 'mitglied'
    ? members.filter(m => reigns.some(r => r.member === m))
    : [...new Set(reigns.map(r => r.title))]
  return names.map((name) => {
    const own = reigns.filter(r => (r.member ?? r.title) === name)
    const cells = steps.value.map((st, i) => {
      const r = own.find(x => x.from <= i && i < x.until)
      return { held: !!r, label: r ? `${formatDate(st.date)} ${st.brauhaus}\n${barTitle(r)}` : `${formatDate(st.date)} ${st.brauhaus}` }
    })
    return { name, color: scope === 'mitglied' ? memberColor(name) : tone, cells }
  })
}
const faded = (scope: AwardScope, name: string) => scope === 'mitglied' && focus.value != null && focus.value !== name
/** blocks never get narrower than 0.75rem, like on the Anwesenheit grid */
const cols = computed(() => ({ gridTemplateColumns: `repeat(${N.value}, minmax(0.75rem, 1fr))` }))
/** empty blocks alternate light / darker grey from year to year, so the years stand apart */
const altYear = computed(() => {
  let k = 0
  return steps.value.map((st, i) => {
    if (i > 0 && st.date.slice(0, 4) !== steps.value[i - 1]!.date.slice(0, 4)) k += 1
    return k % 2 === 1
  })
})
/** year labels under every grid: at the first Stammtisch of each year */
const yearCells = computed(() => steps.value.map((st, i) => {
  const y = st.date.slice(0, 4)
  return i === 0 || y !== steps.value[i - 1]!.date.slice(0, 4) ? { label: y, border: i > 0 } : { label: '', border: false }
}))

const openRows = ref(new Set<string>())

/**
 * #verlauf-<type> (the link from an award's card in the Übersicht) opens that award's list,
 * highlights it and scrolls to it once the tab is shown
 */
const route = useRoute()
const target = ref<string | null>(null)
const fromHash = async () => {
  const m = /^#verlauf-(.+)$/.exec(decodeURIComponent(route.hash))
  target.value = m && history.value.awards.some(a => a.type === m[1] && a.reigns.length) ? m[1]! : null
  if (!target.value) return
  openRows.value.add(target.value)
  await nextTick()
  document.getElementById(`verlauf-${target.value}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
onMounted(fromHash)
watch(() => route.hash, fromHash)
const toggle = (type: string) => {
  if (openRows.value.has(type)) openRows.value.delete(type)
  else openRows.value.add(type)
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <p class="text-sm text-muted-foreground">
      Tippe auf einen Award für alle Wechsel. Einmalige Awards wie „Neues Mitglied“ stehen nur in der
      <NuxtLink
        to="/awards"
        class="underline underline-offset-2 hover:text-foreground"
      >Übersicht</NuxtLink>.
    </p>

    <section
      v-for="s in sections"
      :id="s.id"
      :key="s.scope"
      class="flex scroll-mt-20 flex-col gap-4"
    >
      <div class="flex flex-col gap-1">
        <h2 class="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <component
            :is="s.icon"
            class="size-5 text-muted-foreground"
            aria-hidden="true"
          />
          {{ s.title }}
        </h2>
        <p class="text-sm text-muted-foreground">
          {{ s.description }}
        </p>
      </div>

      <!-- legend: tap a member to pick out their bars -->
      <div
        v-if="s.scope === 'mitglied'"
        class="flex flex-wrap gap-2"
        role="group"
        aria-label="Mitglied hervorheben"
      >
        <button
          v-for="m in members"
          :key="m"
          type="button"
          class="inline-flex items-center gap-2 rounded-md border px-2.5 py-1 text-sm transition-colors hover:bg-accent"
          :class="focus === m ? 'bg-accent font-medium' : focus ? 'opacity-50' : ''"
          :aria-pressed="focus === m"
          @click="focus = focus === m ? null : m"
        >
          <span
            class="size-3 rounded-sm"
            :style="{ background: memberColor(m) }"
            aria-hidden="true"
          />
          {{ m }}
          <span
            class="text-xs text-muted-foreground tabular-nums"
            :title="`${totals.get(m)} Stammtische mit Award`"
          >{{ totals.get(m) }}</span>
        </button>
      </div>

      <Card class="gap-0 py-2">
        <div class="divide-y">
          <div
            v-for="a in s.awards"
            :id="`verlauf-${a.type}`"
            :key="a.type"
            class="scroll-mt-20 px-4 py-2.5 transition-colors"
            :class="target === a.type && 'bg-accent/50'"
          >
            <!-- names on the left, a coloured block for every Stammtisch they held it -->
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="flex min-w-0 flex-1 items-center gap-2 text-left"
                :aria-expanded="openRows.has(a.type)"
                @click="toggle(a.type)"
              >
                <span
                  class="grid size-7 shrink-0 place-items-center rounded-md text-black"
                  :style="{ background: TONE_COLOR[a.def.tone] }"
                >
                  <component
                    :is="a.def.icon"
                    class="size-4"
                    aria-hidden="true"
                  />
                </span>
                <span class="flex min-w-0 flex-col">
                  <span class="truncate text-sm font-medium">{{ a.def.label }}</span>
                  <span class="truncate text-xs text-muted-foreground">
                    {{ current(a.reigns).length ? `Aktuell: ${[...new Set(current(a.reigns))].join(', ')}` : 'Gerade niemand' }}
                  </span>
                </span>
                <ChevronDown
                  class="ml-auto size-4 shrink-0 text-muted-foreground transition-transform"
                  :class="openRows.has(a.type) && 'rotate-180'"
                  aria-hidden="true"
                />
              </button>
              <!-- to the award's description in the Übersicht -->
              <NuxtLink
                :to="`/awards#${a.type}`"
                class="inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                :aria-label="`Beschreibung von ${a.def.label}`"
              >
                <Info
                  class="size-3.5"
                  aria-hidden="true"
                /> Info
              </NuxtLink>
            </div>

            <div
              class="mt-2 grid gap-x-2 sm:gap-x-3"
              :class="s.scope === 'mitglied' ? 'grid-cols-[4.5rem_1fr] sm:grid-cols-[6rem_1fr]' : 'grid-cols-[6rem_1fr] sm:grid-cols-[9rem_1fr]'"
            >
              <div class="flex min-w-0 flex-col gap-px sm:gap-0.5">
                <span
                  v-for="h in holderRows(a.reigns, s.scope, TONE_COLOR[a.def.tone])"
                  :key="h.name"
                  class="block h-3 truncate text-xs leading-3 font-medium transition-opacity sm:h-3.5 sm:leading-3.5"
                  :class="faded(s.scope, h.name) && 'opacity-30'"
                  :title="h.name"
                >
                  {{ h.name }}
                </span>
              </div>
              <div
                class="cursor-pointer overflow-x-auto select-none pointer-coarse:[scrollbar-width:none] pointer-coarse:[&::-webkit-scrollbar]:hidden pointer-fine:cursor-grab pointer-fine:pb-1 pointer-fine:[scrollbar-width:thin] pointer-fine:active:cursor-grabbing"
                data-timeline
                @pointerdown="dragStart"
                @pointermove="dragMove"
                @pointerup="dragEnd"
                @pointercancel="dragEnd"
                @click="clickTimeline(a.type)"
              >
                <div
                  class="flex flex-col gap-px sm:gap-0.5"
                  :style="{ width: trackWidth }"
                >
                  <div
                    v-for="h in holderRows(a.reigns, s.scope, TONE_COLOR[a.def.tone])"
                    :key="h.name"
                    class="grid gap-px transition-opacity sm:gap-0.5"
                    :class="faded(s.scope, h.name) && 'opacity-20'"
                    :style="cols"
                  >
                    <span
                      v-for="(c, i) in h.cells"
                      :key="i"
                      class="h-3 rounded-[3px] sm:h-3.5 sm:rounded-[4px]"
                      :class="c.held ? '' : altYear[i] ? 'bg-muted-foreground/35' : 'bg-muted-foreground/20'"
                      :style="c.held ? { background: h.color } : undefined"
                      :title="c.label"
                    />
                  </div>

                  <!-- year axis: label at the first Stammtisch of each year -->
                  <div
                    class="mt-0.5 grid gap-px text-[11px] leading-tight text-muted-foreground tabular-nums sm:gap-0.5"
                    :style="cols"
                  >
                    <span
                      v-for="(y, i) in yearCells"
                      :key="i"
                      class="overflow-visible whitespace-nowrap"
                      :class="y.border ? 'border-l border-muted-foreground/50 pl-0.5' : ''"
                    >{{ y.label }}</span>
                  </div>
                </div>
              </div>
            </div>
            <!-- every change of hands, newest first -->
            <div
              v-if="openRows.has(a.type)"
              class="mt-3"
              :class="s.scope === 'mitglied' ? 'md:ml-[6.5rem]' : 'md:ml-[9.5rem]'"
            >
              <ul class="flex flex-col divide-y text-sm">
                <li
                  v-for="r in [...a.reigns].reverse()"
                  :key="r.key"
                >
                  <NuxtLink
                    :to="r.to"
                    class="-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-1.5 transition-colors hover:bg-accent"
                  >
                    <span class="flex min-w-0 items-center gap-2">
                      <span
                        class="size-2.5 shrink-0 rounded-sm"
                        :style="{ background: r.member ? memberColor(r.member) : TONE_COLOR[a.def.tone] }"
                        aria-hidden="true"
                      />
                      <span class="flex min-w-0 flex-col">
                        <span class="truncate font-medium">
                          {{ r.title }}<span
                            v-if="r.date"
                            class="font-normal text-muted-foreground"
                          > · {{ formatDate(r.date) }}</span>
                        </span>
                        <span class="truncate text-xs text-muted-foreground tabular-nums">
                          {{ formatDate(fromDate(r)) }} – {{ untilLabel(r) }} · {{ span(r) }}
                        </span>
                      </span>
                    </span>
                    <span
                      v-if="r.detail"
                      class="shrink-0 text-right text-muted-foreground tabular-nums"
                    >{{ r.detail }}</span>
                  </NuxtLink>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </Card>
    </section>
  </div>
</template>
