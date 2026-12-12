<script setup lang="ts">
/** the awards that changed hands at one Stammtisch, folded out under it on the Timeline */
import { ArrowRight, Store, Users } from '@lucide/vue'
import type { Component } from 'vue'
import type { AwardChange, Reign } from '@/lib/award-history'
import type { AwardScope } from '@/lib/awards'
import { formatDate } from '@/lib/format'
import { memberColor } from '@/lib/members'
import { TONE_COLOR } from '@/lib/score-color'

const props = defineProps<{ nr: number }>()

const { getAwardChanges } = useStammtisch()

const GROUPS: { scope: AwardScope, icon: Component, title: string }[] = [
  { scope: 'mitglied', icon: Users, title: 'Mitglieder' },
  { scope: 'brauhaus', icon: Store, title: 'Brauhäuser' },
]

const changes = getAwardChanges(props.nr)
const groups = GROUPS
  .map(g => ({ ...g, changes: changes.filter(c => c.def.scope === g.scope) }))
  .filter(g => g.changes.length)

const names = (reigns: Reign[]) => [...new Set(reigns.map(r => r.title))].join(', ')
/** the value it was won with; left out when several winners have different ones */
const value = (c: AwardChange) => {
  const values = new Set(c.won.map(r => r.wonWith))
  return values.size === 1 ? [...values][0] : undefined
}
/** what the arrow alone doesn't say */
const note = (c: AwardChange) => {
  if (c.premiere) return 'Zum ersten Mal vergeben'
  if (c.kept.length) return c.won.length ? `Geteilt mit ${names(c.kept)}` : `Weiterhin: ${names(c.kept)}`
  if (!c.won.length) return 'Jetzt ohne Träger'
  return c.lost.length ? '' : 'War zuletzt frei'
}
const holderTitle = (r: Reign) => (r.date ? `${r.title} (${formatDate(r.date)})` : r.title)
</script>

<template>
  <div class="flex flex-col gap-3">
    <section
      v-for="g in groups"
      :key="g.scope"
    >
      <h3 class="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <component
          :is="g.icon"
          class="size-3.5"
          aria-hidden="true"
        />
        {{ g.title }}
      </h3>
      <ul class="divide-y">
        <li
          v-for="c in g.changes"
          :key="c.def.type"
          class="flex items-start gap-3 py-2"
        >
          <span
            class="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md text-black"
            :style="{ background: TONE_COLOR[c.def.tone] }"
          >
            <component
              :is="c.def.icon"
              class="size-4"
              aria-hidden="true"
            />
          </span>
          <div class="flex min-w-0 flex-1 flex-col gap-0.5">
            <div class="flex items-baseline justify-between gap-3">
              <!-- to this award's timeline in the Verlauf tab -->
              <NuxtLink
                :to="{ path: '/awards', query: { ansicht: 'verlauf' }, hash: `#verlauf-${c.def.type}` }"
                class="min-w-0 text-sm font-medium underline-offset-2 hover:underline"
              >
                {{ c.def.label }}
              </NuxtLink>
              <span
                v-if="value(c)"
                class="shrink-0 text-right text-xs text-muted-foreground tabular-nums"
              >{{ value(c) }}</span>
            </div>
            <!-- old holders → new holders -->
            <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
              <NuxtLink
                v-for="r in c.lost"
                :key="r.key"
                :to="r.to"
                :title="holderTitle(r)"
                class="text-muted-foreground line-through hover:text-foreground"
              >
                <span class="sr-only">Verloren: </span>{{ r.title }}
              </NuxtLink>
              <ArrowRight
                v-if="c.lost.length && c.won.length"
                class="size-3.5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <NuxtLink
                v-for="r in c.won"
                :key="r.key"
                :to="r.to"
                :title="holderTitle(r)"
                class="inline-flex items-center gap-1.5 underline-offset-2 hover:underline"
              >
                <span
                  class="size-2.5 shrink-0 rounded-sm"
                  :style="{ background: r.member ? memberColor(r.member) : TONE_COLOR[c.def.tone] }"
                  aria-hidden="true"
                />
                <span><span class="sr-only">Gewonnen: </span>{{ r.title }}</span>
              </NuxtLink>
            </div>
            <p
              v-if="note(c)"
              class="text-xs text-muted-foreground"
            >
              {{ note(c) }}
            </p>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>
