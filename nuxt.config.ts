// https://nuxt.com/docs/api/configuration/nuxt-config
import { existsSync, readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import { latestVersionScript } from './app/lib/latest-version'

/** Every restaurant and participant page, so `nuxt generate` emits them even if nothing links to them. */
const detailRoutes = (): string[] => {
  const file = new URL('./data/stammtisch.json', import.meta.url)
  if (!existsSync(file)) return []
  const { visits, participants } = JSON.parse(readFileSync(file, 'utf8')) as {
    visits: { slug: string }[]
    participants: { slug: string }[]
  }
  return [
    '/analyse',
    '/awards',
    '/changelog',
    '/satzung',
    '/teilen',
    '/timeline',
    '/tools',
    ...new Set(visits.map(v => `/brauhaus/${v.slug}`)),
    ...participants.map(p => `/teilnehmer/${p.slug}`),
  ]
}

/** the time of the build, so a page can tell whether another build is newer than itself (lib/latest-version.ts) */
const buildId = String(Date.now())

export default defineNuxtConfig({
  buildId,
  modules: ['@nuxt/eslint', 'shadcn-nuxt'],
  devtools: { enabled: true },
  app: {
    head: {
      htmlAttrs: { lang: 'de' },
      title: 'Stammtisch-Tracker',
      meta: [{ name: 'robots', content: 'noindex, nofollow' }],
      // apply the saved theme before first paint so dark mode doesn't flash white
      script: [{
        innerHTML: `try{var m=localStorage.getItem('stammtisch-theme');if(m==='dark'||((!m||m==='auto')&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`,
        tagPosition: 'head',
      },
      // always the current version: an old saved page reloads itself (not in dev, which has no builds)
      ...(process.env.NODE_ENV === 'production'
        ? [{ innerHTML: latestVersionScript(buildId, process.env.NUXT_APP_BASE_URL || '/'), tagPosition: 'head' as const }]
        : [])],
    },
  },
  css: ['~/assets/css/main.css'],
  compatibilityDate: '2025-07-15',
  nitro: {
    prerender: {
      routes: detailRoutes(),
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
  typescript: {
    strict: true,
  },
  eslint: {
    config: {
      stylistic: true,
    },
  },
  shadcn: {
    prefix: '',
    componentDir: '@/components/ui',
  },
})
