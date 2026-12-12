<script setup lang="ts">
import { CHANGELOG } from '@/lib/changelog'

useHead({ title: 'Changelog · Stammtisch-Tracker' })
</script>

<template>
  <AppPage title="Changelog">
    <section
      v-for="r in CHANGELOG"
      :key="r.version"
    >
      <h2 class="font-semibold">
        {{ r.version }}
      </h2>
      <ul class="mt-1 list-disc pl-5 text-sm leading-relaxed">
        <li
          v-for="c in r.changes"
          :key="c"
        >
          {{ c }}
        </li>
      </ul>
    </section>
  </AppPage>
</template>
