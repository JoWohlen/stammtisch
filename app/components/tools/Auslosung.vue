<script setup lang="ts">
import { Check, Dices } from '@lucide/vue'
import { memberColor } from '@/lib/members'

/** Draws random members; no name comes up twice within one draw. */
const { participants } = useStammtisch()
const names = participants.map(p => p.name)

/** who is in the pot */
const selected = ref(new Set(names))
const pot = computed(() => names.filter(n => selected.value.has(n)))
const allSelected = computed(() => pot.value.length === names.length)

const toggle = (name: string) => {
  if (!selected.value.delete(name)) selected.value.add(name)
}
const toggleAll = () => {
  selected.value = new Set(allSelected.value ? [] : names)
}

/** the wish stays when the pot gets smaller, so it is back once the pot grows again */
const wanted = ref(1)
const count = computed(() => Math.min(wanted.value, Math.max(pot.value.length, 1)))

const drawn = ref<string[]>([])
/** key of the result, so every draw replays the animation, even with the same names */
const drawNr = ref(0)

const draw = () => {
  // partial Fisher–Yates: every order is equally likely
  const pool = [...pot.value]
  for (let i = 0; i < count.value; i++) {
    const j = i + Math.floor(Math.random() * (pool.length - i))
    ;[pool[i], pool[j]] = [pool[j]!, pool[i]!]
  }
  drawn.value = pool.slice(0, count.value)
  drawNr.value++
}
</script>

<template>
  <Card class="mx-auto w-full max-w-xl">
    <CardContent class="flex flex-col gap-5">
      <div class="flex flex-col gap-2">
        <div class="flex items-center justify-between gap-3 text-sm">
          <span
            id="auslosung-pot"
            class="text-muted-foreground"
          >Im Topf: {{ pot.length }} von {{ names.length }}</span>
          <button
            type="button"
            class="font-medium underline-offset-4 hover:underline"
            @click="toggleAll"
          >
            {{ allSelected ? 'Alle abwählen' : 'Alle auswählen' }}
          </button>
        </div>
        <div
          class="flex flex-wrap gap-2"
          role="group"
          aria-labelledby="auslosung-pot"
        >
          <button
            v-for="name in names"
            :key="name"
            type="button"
            class="inline-flex h-10 items-center gap-2 rounded-md border px-3 text-sm font-medium transition-colors hover:bg-accent"
            :class="selected.has(name) ? 'bg-background shadow-xs' : 'border-dashed text-muted-foreground'"
            :aria-pressed="selected.has(name)"
            @click="toggle(name)"
          >
            <span
              class="grid size-4 shrink-0 place-items-center rounded-full border-2"
              :style="{ borderColor: memberColor(name), backgroundColor: selected.has(name) ? memberColor(name) : 'transparent' }"
              aria-hidden="true"
            >
              <Check
                v-if="selected.has(name)"
                class="size-2.5 text-white"
                stroke-width="4"
              />
            </span>
            {{ name }}
          </button>
        </div>
      </div>

      <div class="flex items-center justify-between gap-3">
        <span class="text-sm text-muted-foreground">Wie viele Namen?</span>
        <ToolsStepper
          :model-value="count"
          label="Anzahl Namen"
          :min="1"
          :max="Math.max(pot.length, 1)"
          @update:model-value="wanted = $event"
        />
      </div>

      <button
        type="button"
        class="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
        :disabled="!pot.length"
        @click="draw"
      >
        <Dices
          class="size-4"
          aria-hidden="true"
        />
        {{ drawn.length ? 'Nochmal auslosen' : 'Auslosen' }}
      </button>

      <div aria-live="polite">
        <ol
          v-if="drawn.length"
          :key="drawNr"
          class="flex flex-col gap-2"
        >
          <li
            v-for="(name, i) in drawn"
            :key="name"
            class="flex items-center gap-3 rounded-lg border bg-background px-4 py-3 text-xl font-semibold motion-safe:animate-in motion-safe:duration-300 motion-safe:fill-mode-both motion-safe:fade-in motion-safe:zoom-in-90"
            :style="{ animationDelay: `${i * 150}ms` }"
          >
            <span
              v-if="drawn.length > 1"
              class="w-6 text-sm font-normal text-muted-foreground tabular-nums"
            >{{ i + 1 }}.</span>
            <span
              class="size-3 shrink-0 rounded-full"
              :style="{ backgroundColor: memberColor(name) }"
              aria-hidden="true"
            />
            {{ name }}
          </li>
        </ol>
      </div>
    </CardContent>
  </Card>
</template>
