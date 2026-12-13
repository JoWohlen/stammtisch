export interface Release {
  /** major.minor.patch */
  version: string
  changes: string[]
}

/**
 * Every version of the app, newest first; the first entry is the current version (shown in the menu).
 * For a release, add an entry at the top. New features raise the middle number (1.7.0 → 1.8.0), pure fixes
 * the last one (1.7.0 → 1.7.1). A new evening in the data is no new version.
 */
export const CHANGELOG: [Release, ...Release[]] = [
  {
    version: '1.2.1',
    changes: [
      'Die App ist beim Öffnen schneller bereit, vor allem bei schlechtem Netz',
      'Beim Öffnen wird immer die aktuelle Version geladen, auch wenn das Handy noch eine alte gespeichert hat',
      'Die Versionsnummer steht jetzt oben in der Leiste neben dem Namen',
    ],
  },
  {
    version: '1.2.0',
    changes: [
      'Neue Seite Tools: zwischen den Tools kann man wischen, und das Menü führt direkt zu jedem',
      'Kostenrechner: Bier und Trinkgeld eingeben, sehen, was jeder zahlt, und das Ergebnis als übersichtliche Nachricht teilen',
      'Auslosung: zieht zufällige Namen aus den Mitgliedern',
      'Das Menü ist nach Bereichen sortiert, und die Suche steht jetzt bei den Tools',
    ],
  },
  {
    version: '1.1.0',
    changes: [
      'Verlauf der Awards: wer welchen Award wann hatte, mit einem Kästchen pro Stammtisch wie bei der Anwesenheit',
      'Awards haben zwei Ansichten, Übersicht und Verlauf, zwischen denen man wischen kann',
      'Von jedem Award geht es direkt zu seinem Verlauf und zurück',
      'Im Verlauf hat jeder Award eine eigene Zeitleiste, die man am Computer mit der Maus ziehen kann',
      'Die Timeline zeigt zu jedem Stammtisch, welche Awards gewechselt haben',
      'Zwei neue Mitglieder-Awards: Snob und Harzer',
      'Millionär wird jetzt, wer pro Abend am meisten ausgibt. Die teuersten geplanten Abende bekommen den Snob',
      'Den Award Fleißig gibt es nicht mehr',
      'Changelog mit Versionsnummern',
    ],
  },
  {
    version: '1.0.0',
    changes: [
      'Die Timeline verrät, wer als Nächstes plant',
      'Das Menü führt direkt zu den einzelnen Bereichen von Analyse und Awards',
      'Ein paar versteckte Überraschungen',
      'Läuft flüssiger, vor allem auf älteren Handys',
    ],
  },
  {
    version: '0.9.0',
    changes: [
      'Timeline mit allen Stammtischen und ihren Höhepunkten',
      'Seite zum Teilen mit QR-Code',
      'Weitere Awards, zum Beispiel Marathonläufer, Auferstanden und Fleißig',
      'Überarbeitete Diagramme, vor allem zu den Biersorten',
    ],
  },
  {
    version: '0.8.0',
    changes: [
      'Menü und Nachtmodus',
      'Eigene Seite für alle Awards mit Erklärung',
      'Wischen zwischen Mitgliedern, Stammtischen und Analyse-Bereichen',
      'Viele neue Auswertungen, zum Beispiel Bierpreis, Geschmack und Saison',
    ],
  },
  {
    version: '0.7.0',
    changes: [
      'Diagramme lassen sich im Vollbild öffnen',
      'Karte überarbeitet, mit besserem Zoom',
    ],
  },
  {
    version: '0.6.0',
    changes: [
      'Suche nach Brauhäusern',
      'Anwesenheit: wer wann dabei war',
      'Auswertung, wie Planer ihre eigenen Abende bewerten',
      'Die Karte zeigt den Rhein',
      'Bessere Darstellung auf dem Handy',
    ],
  },
  {
    version: '0.5.0',
    changes: [
      'Die ersten Awards für Stammtische',
      'Fun Facts auf der Übersicht',
      'Satzung',
      'Karte mit allen Brauhäusern, dazu Adresse und Brauhäuser in der Nähe',
    ],
  },
  {
    version: '0.4.0',
    changes: [
      'Übersicht mit den wichtigsten Zahlen',
      'Seiten für jedes Brauhaus und jedes Mitglied',
      'Erste Analysen zu Bewertungen, Bier und Preis/Leistung',
    ],
  },
]

export const APP_VERSION = CHANGELOG[0].version
