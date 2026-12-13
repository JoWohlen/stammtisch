<script setup lang="ts">
import { Check, Copy, Mail, MessageCircle, MessageSquare, Plus, Share2, X } from '@lucide/vue'
import { useClipboard } from '@vueuse/core'
import { abrechnungText, formatCents as euro, parseAnzahl, parseCents, teileAuf } from '@/lib/aufteilung'
import { sum } from '@/lib/stats'

/** What everyone pays of the shared costs (beer and tip). */
const { participants } = useStammtisch()

interface Posten { id: number, anzahl: string, preis: string }
let nextId = 0
const neuerPosten = (): Posten => ({ id: nextId++, anzahl: '', preis: '' })

const posten = ref<Posten[]>([neuerPosten()])
const trinkgeld = ref('')
const personen = ref(participants.length)

/** the wish stays when there are fewer people; at least one person drinks */
const ohneWanted = ref(0)
const ohneBier = computed({
  get: () => Math.min(ohneWanted.value, personen.value - 1),
  set: n => (ohneWanted.value = n),
})

const zeilen = computed(() => posten.value.map((p) => {
  const anzahl = parseAnzahl(p.anzahl)
  const preis = parseCents(p.preis)
  return { posten: p, anzahl, preis, summe: anzahl == null || preis == null ? null : anzahl * preis }
}))
const trinkgeldCents = computed(() => parseCents(trinkgeld.value))

/** null while something can't be read as a number */
const ergebnis = computed(() => {
  if (trinkgeldCents.value == null || zeilen.value.some(z => z.summe == null)) return null
  const bier = sum(zeilen.value.map(z => z.summe!))
  return {
    bier,
    gesamt: bier + trinkgeldCents.value,
    ...teileAuf(bier, trinkgeldCents.value, personen.value, ohneBier.value),
  }
})

/** the message to share, null while there is nothing to share */
const nachrichten = computed(() => {
  const e = ergebnis.value
  if (!e?.gesamt) return null
  const abrechnung = {
    posten: zeilen.value.map(z => ({ anzahl: z.anzahl!, preis: z.preis! })),
    trinkgeld: trinkgeldCents.value!,
    personen: personen.value,
    ohne: ohneBier.value,
    mitBier: e.mitBier,
    ohneBier: e.ohneBier,
  }
  return { fett: abrechnungText(abrechnung, true), schlicht: abrechnungText(abrechnung) }
})
/** for the share sheet and copying: the target is unknown there, so it is written for WhatsApp */
const nachricht = computed(() => nachrichten.value?.fett ?? null)

/** native share sheet (any messenger) — only offered on HTTPS (or localhost) */
const canShare = ref(false)
/** touch device: gets a share button even without the native sheet, as on /teilen (assumed until mounted, so the label doesn't jump on phones) */
const isMobile = ref(true)
onMounted(() => {
  canShare.value = typeof navigator.share === 'function'
  isMobile.value = matchMedia('(pointer: coarse)').matches
})
const showShare = computed(() => canShare.value || isMobile.value)
// legacy: also copies without HTTPS
const { copy, copied } = useClipboard({ legacy: true, copiedDuring: 2000 })

/** fallback targets on phones when the native share sheet isn't available */
const targetsOpen = ref(false)
const targets = computed(() => {
  const fett = encodeURIComponent(nachrichten.value?.fett ?? '')
  const schlicht = encodeURIComponent(nachrichten.value?.schlicht ?? '')
  return [
    { label: 'WhatsApp', icon: MessageCircle, href: `https://wa.me/?text=${fett}` },
    { label: 'SMS', icon: MessageSquare, href: `sms:?&body=${schlicht}` },
    { label: 'E-Mail', icon: Mail, href: `mailto:?subject=${encodeURIComponent('Stammtisch-Abrechnung')}&body=${schlicht}` },
  ]
})

const share = async () => {
  if (!nachricht.value) return
  if (!showShare.value) return copy(nachricht.value)
  if (!canShare.value) {
    targetsOpen.value = !targetsOpen.value
    return
  }
  try {
    await navigator.share({ text: nachricht.value })
  }
  catch (e) {
    // the user closing the share sheet is not an error; if it can't open, use the fallback from now on
    if ((e as DOMException).name === 'AbortError') return
    canShare.value = false
    targetsOpen.value = isMobile.value
  }
}

const list = useTemplateRef<HTMLElement>('list')
const addPosten = async () => {
  posten.value.push(neuerPosten())
  await nextTick()
  list.value?.querySelector<HTMLInputElement>('li:last-child input')?.focus()
}
const removePosten = (id: number) => {
  posten.value = posten.value.filter(p => p.id !== id)
}

// text-base: iOS zooms into smaller inputs
const INPUT = 'h-10 w-full min-w-0 rounded-md border bg-background px-2 text-right text-base tabular-nums shadow-xs focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aria-invalid:border-red-500'
const COLS = 'grid grid-cols-[3.5rem_minmax(0,1fr)_4.75rem_2rem] items-center gap-2'
</script>

<template>
  <Card class="mx-auto w-full max-w-xl">
    <CardContent class="flex flex-col gap-5">
      <section class="flex flex-col gap-2">
        <h2 class="text-sm font-medium">
          Bier laut Rechnung
        </h2>
        <div
          class="text-right text-xs text-muted-foreground"
          :class="COLS"
          aria-hidden="true"
        >
          <span>Anzahl</span>
          <span>Einzelpreis (€)</span>
          <span>Summe</span>
        </div>
        <ul
          ref="list"
          class="flex flex-col gap-2"
        >
          <li
            v-for="(z, i) in zeilen"
            :key="z.posten.id"
            :class="COLS"
          >
            <input
              v-model="z.posten.anzahl"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              placeholder="1"
              :class="INPUT"
              :aria-label="`Bier ${i + 1}: Anzahl`"
              :aria-invalid="z.anzahl == null"
            >
            <input
              v-model="z.posten.preis"
              type="text"
              inputmode="decimal"
              autocomplete="off"
              placeholder="0,00"
              :class="INPUT"
              :aria-label="`Bier ${i + 1}: Einzelpreis in Euro`"
              :aria-invalid="z.preis == null"
            >
            <span class="text-right text-sm tabular-nums">{{ z.summe == null ? '–' : euro(z.summe) }}</span>
            <button
              v-if="posten.length > 1"
              type="button"
              class="grid h-10 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              :aria-label="`Bier ${i + 1} entfernen`"
              @click="removePosten(z.posten.id)"
            >
              <X
                class="size-4"
                aria-hidden="true"
              />
            </button>
          </li>
        </ul>
        <button
          type="button"
          class="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-dashed text-sm font-medium transition-colors hover:bg-accent"
          @click="addPosten"
        >
          <Plus
            class="size-4"
            aria-hidden="true"
          />
          Weiteres Bier
        </button>
      </section>

      <label class="flex items-center justify-between gap-3 text-sm font-medium">
        Trinkgeld (€)
        <span class="w-32">
          <input
            v-model="trinkgeld"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            placeholder="0,00"
            :class="INPUT"
            :aria-invalid="trinkgeldCents == null"
          >
        </span>
      </label>

      <div class="flex items-center justify-between gap-3">
        <span class="text-sm font-medium">Personen</span>
        <ToolsStepper
          v-model="personen"
          label="Personen"
          :min="1"
          :max="99"
        />
      </div>
      <div class="flex items-center justify-between gap-3">
        <span class="text-sm">
          <span class="font-medium">Davon ohne Bier</span>
          <span class="block text-muted-foreground">zahlen nur beim Trinkgeld mit</span>
        </span>
        <ToolsStepper
          v-model="ohneBier"
          label="Davon ohne Bier"
          :min="0"
          :max="personen - 1"
        />
      </div>

      <div
        class="rounded-lg border bg-muted/50 p-4"
        aria-live="polite"
      >
        <p
          v-if="!ergebnis"
          class="text-sm text-muted-foreground"
        >
          Bitte die rot markierten Felder prüfen
        </p>
        <dl
          v-else
          class="flex flex-col gap-1.5 text-sm tabular-nums"
        >
          <div class="flex justify-between gap-3 text-muted-foreground">
            <dt>Bier</dt>
            <dd>{{ euro(ergebnis.bier) }}</dd>
          </div>
          <div class="flex justify-between gap-3 text-muted-foreground">
            <dt>Trinkgeld</dt>
            <dd>{{ euro(trinkgeldCents ?? 0) }}</dd>
          </div>
          <div class="flex justify-between gap-3 border-b pb-2">
            <dt>Wird geteilt</dt>
            <dd>{{ euro(ergebnis.gesamt) }}</dd>
          </div>
          <div class="flex items-baseline justify-between gap-3 pt-1 font-semibold">
            <dt>{{ ohneBier ? 'Pro Person mit Bier' : 'Pro Person' }}</dt>
            <dd class="text-2xl">
              {{ euro(ergebnis.mitBier) }}
            </dd>
          </div>
          <div
            v-if="ohneBier"
            class="flex items-baseline justify-between gap-3 font-semibold"
          >
            <dt>Pro Person ohne Bier</dt>
            <dd class="text-lg">
              {{ euro(ergebnis.ohneBier) }}
            </dd>
          </div>
        </dl>
        <p
          v-if="ergebnis"
          class="mt-1.5 text-xs text-muted-foreground"
        >
          Auf den Cent aufgerundet
        </p>
      </div>

      <!-- always there, so it is clear from the start that the result can be shared -->
      <button
        type="button"
        class="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
        :disabled="!nachricht"
        :aria-expanded="showShare && !canShare ? targetsOpen : undefined"
        @click="share"
      >
        <component
          :is="showShare ? Share2 : copied ? Check : Copy"
          class="size-4"
          aria-hidden="true"
        />
        {{ showShare ? 'Teilen' : copied ? 'Text kopiert' : 'Text kopieren' }}
      </button>

      <div
        v-if="nachricht && targetsOpen && !canShare"
        class="grid grid-cols-2 gap-2"
      >
        <a
          v-for="t in targets"
          :key="t.label"
          :href="t.href"
          target="_blank"
          rel="noopener"
          class="inline-flex h-10 items-center justify-center gap-2 rounded-md border bg-background px-3 text-sm font-medium shadow-xs transition-colors hover:bg-accent"
        >
          <component
            :is="t.icon"
            class="size-4"
            aria-hidden="true"
          />
          {{ t.label }}
        </a>
        <button
          type="button"
          class="inline-flex h-10 items-center justify-center gap-2 rounded-md border bg-background px-3 text-sm font-medium shadow-xs transition-colors hover:bg-accent"
          @click="copy(nachricht)"
        >
          <component
            :is="copied ? Check : Copy"
            class="size-4"
            aria-hidden="true"
          />
          {{ copied ? 'Kopiert' : 'Kopieren' }}
        </button>
      </div>
    </CardContent>
  </Card>
</template>
