/** Splits the shared part of a bill. All amounts are whole cents, so nothing is lost to floating point. */
import { formatEuro } from '@/lib/format'

export const formatCents = (cents: number): string => formatEuro(cents / 100, true)

/** '2,20' · '2.2' · '15' → cents; empty → 0; anything else → null */
export function parseCents(input: string): number | null {
  const s = input.trim()
  if (!s) return 0
  const m = /^(\d*)(?:[.,](\d{0,2}))?$/.exec(s)
  if (!m || !(m[1] || m[2])) return null
  return Number(m[1] || 0) * 100 + Number((m[2] ?? '').padEnd(2, '0'))
}

/** '12' → 12; empty → 1 (an entry with only a price is one piece); anything else → null */
export function parseAnzahl(input: string): number | null {
  const s = input.trim()
  if (!s) return 1
  return /^\d+$/.test(s) ? Number(s) : null
}

export interface Anteile {
  /** what someone who drinks pays: their part of the beer and of the tip */
  mitBier: number
  /** what someone who doesn't drink pays: only their part of the tip */
  ohneBier: number
}

/**
 * Beer is split among those who drink, the tip among everyone (Satzung, rules 5 and 6).
 * Rounded up to the cent, so whoever paid the bill is never short.
 */
export function teileAuf(bier: number, trinkgeld: number, personen: number, ohneBier: number): Anteile {
  const trinker = personen - ohneBier
  return {
    // one fraction, so it is rounded only once
    mitBier: Math.ceil((bier * personen + trinkgeld * trinker) / (trinker * personen)),
    ohneBier: Math.ceil(trinkgeld / personen),
  }
}

export interface Abrechnung extends Anteile {
  posten: { anzahl: number, preis: number }[]
  trinkgeld: number
  personen: number
  /** how many of them don't drink */
  ohne: number
}

/**
 * The calculation as a short chat message: what everyone pays first, then how it comes about.
 * Entries without a price are left out. `fett` marks bold text the WhatsApp way (*text*); leave it off
 * where the asterisks would just be shown (SMS, e-mail).
 */
export function abrechnungText(a: Abrechnung, fett = false): string {
  const b = (text: string) => fett ? `*${text}*` : text
  const posten = a.posten.filter(p => p.anzahl * p.preis > 0)
  const gesamt = posten.reduce((summe, p) => summe + p.anzahl * p.preis, a.trinkgeld)
  return [
    b('Stammtisch-Abrechnung'),
    '',
    ...(a.ohne
      ? [b(`Pro Person mit Bier: ${formatCents(a.mitBier)}`), b(`Pro Person ohne Bier: ${formatCents(a.ohneBier)}`)]
      : [b(`Pro Person: ${formatCents(a.mitBier)}`)]),
    '',
    'Dazu kommen alle individuellen Ausgaben wie das eigene Essen, alkoholfreie Getränke oder Kurze.',
    '',
    b('Rechnung'),
    ...posten.map(p => `• Bier: ${p.anzahl} × ${formatCents(p.preis)} = ${formatCents(p.anzahl * p.preis)}`),
    ...(a.trinkgeld ? [`• Trinkgeld: ${formatCents(a.trinkgeld)}`] : []),
    `• Zusammen: ${formatCents(gesamt)}`,
    `• Personen: ${a.personen}${a.ohne ? `, davon ${a.ohne} ohne Bier` : ''}`,
  ].join('\n')
}
