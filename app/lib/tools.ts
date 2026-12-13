/** tabs of the Tools page, shared by the page and the app menu */
export type Tool = 'kostenrechner' | 'auslosung'

export const TOOLS: { key: Tool, label: string, hint: string }[] = [
  { key: 'kostenrechner', label: 'Kostenrechner', hint: 'Bier und Trinkgeld werden geteilt, sein Essen zahlt jeder selbst' },
  { key: 'auslosung', label: 'Auslosung', hint: 'Zieht zufällige Namen aus den Mitgliedern' },
]

export const TOOL_KEYS = TOOLS.map(t => t.key)

export const isTool = (v: unknown): v is Tool => TOOL_KEYS.includes(v as Tool)

/** route to one tab; the first one is the plain page */
export const toolRoute = (t: Tool) => ({
  path: '/tools',
  query: t === TOOL_KEYS[0] ? {} : { tool: t },
})
