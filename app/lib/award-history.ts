import type { Participant, Visit } from '#shared/types'
import { type Award, AWARD_DEFS, type AwardDef, computeAwards, computeMemberAwards } from '@/lib/awards'
import { byDate as sortByDate } from '@/lib/stats'

/**
 * Awards that mark a single event (a first visit, Christmas, a 1 …) are never taken away,
 * so they have no history worth drawing. Everything else is a title that can change hands.
 */
const EVENT_TYPES = new Set([
  'first', 'join', 'weihnachten', 'jubilaeum', 'veedel', 'welt', 'satzung', 'gaeste',
  'kurzfrei', 'hoechststrafe', 'voll', 'm-1812', 'm-gruender',
])

/** the award can change hands, so the Verlauf tab draws it (only once someone has won it) */
export const hasHistory = (type: string) => !EVENT_TYPES.has(type)

/** Brauhaus awards that belong to the place, not to one evening there */
const BY_PLACE = new Set(['stammlokal', 'dom'])

/** One uninterrupted stretch in which someone held an award. */
export interface Reign {
  /** unique within the award */
  key: string
  /** member name, or Brauhaus name */
  title: string
  /** the evening that holds it (Brauhaus awards that belong to one evening) */
  date?: string
  /** member name for member awards (for colour and highlighting) */
  member?: string
  to: string
  /** index of the Stammtisch (oldest = 0) after which the award was won */
  from: number
  /** index of the Stammtisch after which it was lost (exclusive); `steps` while it is still held */
  until: number
  /** the measured value at the end of the stretch */
  detail?: string
  /** the measured value on the evening it was won */
  wonWith?: string
  /** row inside the award's track, so ties don't overlap */
  lane: number
}

export interface AwardHistory {
  def: AwardDef
  reigns: Reign[]
  lanes: number
}

export interface AwardHistoryResult {
  /** every Stammtisch, oldest first; the x axis */
  steps: { nr: number, date: string, brauhaus: string }[]
  awards: AwardHistory[]
}

/**
 * Who held which award after every single Stammtisch: the award rules are run again on the
 * visits up to each evening, as if the later ones hadn't happened yet. Static data → call once.
 */
export function computeAwardHistory(visits: Visit[], participants: Participant[]): AwardHistoryResult {
  const byDate = sortByDate(visits)
  const slugOf = new Map(participants.map(p => [p.name, p.slug]))
  const defs = AWARD_DEFS.filter(d => !EVENT_TYPES.has(d.type) && !d.hidden)

  // type → holder key → the stretch currently being drawn
  const open = new Map<string, Map<string, Reign>>(defs.map(d => [d.type, new Map()]))
  const done = new Map<string, Reign[]>(defs.map(d => [d.type, []]))

  byDate.forEach((_, step) => {
    const prefix = byDate.slice(0, step + 1)
    const held = new Map<string, Map<string, Omit<Reign, 'from' | 'until' | 'lane' | 'wonWith'>>>(defs.map(d => [d.type, new Map()]))
    const put = (a: Award, r: Omit<Reign, 'from' | 'until' | 'lane' | 'wonWith'>) => held.get(a.type)?.set(r.key, r)

    for (const [nr, list] of computeAwards(prefix, participants)) {
      const v = prefix.find(x => x.nr === nr)!
      for (const a of list) {
        const place = BY_PLACE.has(a.type)
        put(a, {
          key: place ? v.slug : String(v.nr),
          title: v.brauhaus,
          date: place ? undefined : v.date,
          to: `/brauhaus/${v.slug}?besuch=${v.nr}`,
          detail: a.detail,
        })
      }
    }
    for (const [name, list] of computeMemberAwards(prefix, participants)) {
      for (const a of list) {
        put(a, { key: name, title: name, member: name, to: `/teilnehmer/${slugOf.get(name) ?? ''}`, detail: a.detail })
      }
    }

    for (const d of defs) {
      const now = held.get(d.type)!
      const running = open.get(d.type)!
      // lost this evening
      for (const [key, r] of running) {
        if (!now.has(key)) {
          r.until = step
          done.get(d.type)!.push(r)
          running.delete(key)
        }
      }
      // won this evening, or kept (the value and the evening it points to may have changed)
      for (const [key, h] of now) {
        const r = running.get(key)
        if (r) Object.assign(r, { ...h, from: r.from })
        else running.set(key, { ...h, wonWith: h.detail, from: step, until: byDate.length, lane: 0 })
      }
    }
  })

  const awards = defs.map((def) => {
    const reigns = [...done.get(def.type)!, ...open.get(def.type)!.values()]
      .sort((a, b) => a.from - b.from || a.title.localeCompare(b.title))
    // greedy lanes: each stretch goes into the first row that is free by then
    const laneEnds: number[] = []
    for (const r of reigns) {
      const lane = laneEnds.findIndex(end => end <= r.from)
      r.lane = lane === -1 ? laneEnds.length : lane
      laneEnds[r.lane] = r.until
    }
    // the same holder can win an award more than once
    for (const r of reigns) r.key = `${r.key}@${r.from}`
    return { def, reigns, lanes: Math.max(1, laneEnds.length) }
  })

  return { steps: byDate.map(v => ({ nr: v.nr, date: v.date, brauhaus: v.brauhaus })), awards }
}

/** One award that changed hands on one evening. */
export interface AwardChange {
  def: AwardDef
  won: Reign[]
  lost: Reign[]
  /** held it before and still do (ties) */
  kept: Reign[]
  /** nobody had ever held it before */
  premiere: boolean
}

/** The same history seen per evening: which awards changed hands after each Stammtisch (by visit nr). */
export function computeAwardChanges({ steps, awards }: AwardHistoryResult): Map<number, AwardChange[]> {
  return new Map(steps.map(({ nr }, step) => [nr, awards.flatMap(({ def, reigns }) => {
    const won = reigns.filter(r => r.from === step)
    const lost = reigns.filter(r => r.until === step)
    if (!won.length && !lost.length) return []
    return [{
      def,
      won,
      lost,
      kept: reigns.filter(r => r.from < step && r.until > step),
      premiere: reigns.every(r => r.from >= step),
    }]
  })]))
}
