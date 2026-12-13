<script setup lang="ts">
import { Minus, Plus } from '@lucide/vue'

/** − number + */
defineProps<{
  min: number
  max: number
  /** what is counted, for screen readers */
  label: string
}>()
const value = defineModel<number>({ required: true })

const BUTTON = 'grid size-10 place-items-center rounded-md border bg-background shadow-xs transition-colors hover:bg-accent disabled:pointer-events-none disabled:opacity-50'
</script>

<template>
  <div
    class="flex shrink-0 items-center gap-1"
    role="group"
    :aria-label="label"
  >
    <button
      type="button"
      :class="BUTTON"
      :aria-label="`${label}: weniger`"
      :disabled="value <= min"
      @click="value = value - 1"
    >
      <Minus
        class="size-4"
        aria-hidden="true"
      />
    </button>
    <span
      class="w-10 text-center text-lg font-semibold tabular-nums"
      aria-live="polite"
    >{{ value }}</span>
    <button
      type="button"
      :class="BUTTON"
      :aria-label="`${label}: mehr`"
      :disabled="value >= max"
      @click="value = value + 1"
    >
      <Plus
        class="size-4"
        aria-hidden="true"
      />
    </button>
  </div>
</template>
