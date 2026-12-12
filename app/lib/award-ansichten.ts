/** tabs of the Awards page, shared by the page and the app menu */
export type AwardAnsicht = 'uebersicht' | 'verlauf'

export const AWARD_ANSICHTEN: { key: AwardAnsicht, label: string, hint: string }[] = [
  { key: 'uebersicht', label: 'Übersicht', hint: 'Alle Auszeichnungen für Brauhäuser und Mitglieder, wie sie vergeben werden und wer sie bekommen hat' },
  { key: 'verlauf', label: 'Verlauf', hint: 'Wer welchen Award wann hatte' },
]

export const AWARD_ANSICHT_KEYS = AWARD_ANSICHTEN.map(a => a.key)

export const isAwardAnsicht = (v: unknown): v is AwardAnsicht => AWARD_ANSICHT_KEYS.includes(v as AwardAnsicht)

/** route to one tab; the first one is the plain page */
export const awardAnsichtRoute = (a: AwardAnsicht) => ({
  path: '/awards',
  query: a === AWARD_ANSICHT_KEYS[0] ? {} : { ansicht: a },
})
