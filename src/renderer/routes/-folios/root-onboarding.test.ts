import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

function readRendererSource(relativePath: string): string {
  return readFileSync(path.resolve(process.cwd(), 'src/renderer', relativePath), 'utf8')
}

describe('Folios first run', () => {
  it('does not redirect new users to the legacy Chatbox guide', () => {
    const root = readRendererSource('routes/__root.tsx')

    expect(root).not.toMatch(/to:\s*['"]\/guide['"]/)
    expect(root).not.toMatch(/router\.navigate\(\{\s*to:\s*['"]\/guide/)
  })

  it('keeps startup and the guide entry free of automatic Chatbox API calls', () => {
    const root = readRendererSource('routes/__root.tsx')
    const guide = readRendererSource('routes/guide/index.tsx')
    const guideSession = readRendererSource('routes/guide/-hooks/useGuideSession.ts')

    expect(root).not.toContain('chatboxai.app')
    expect(guide).not.toContain('chatboxai.app')

    // The guide greeting is rendered locally. The billable guide/chat call is
    // reachable only from the user-triggered sendMessage callback.
    const sendStart = guideSession.indexOf('const sendMessage = useCallback')
    const apiCall = guideSession.indexOf('await sendGuideMessage(')
    expect(sendStart).toBeGreaterThan(-1)
    expect(apiCall).toBeGreaterThan(sendStart)
  })
})
