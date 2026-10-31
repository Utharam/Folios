import { readdirSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from 'vitest'

const ROUTES_DIR = path.resolve(process.cwd(), 'src/renderer/routes')
const TEST_FILE_PATTERN = /\.(test|spec)\.(ts|tsx)$/
const ROUTER_IGNORED_PREFIX = '-'

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name)
    return entry.isDirectory() ? walk(fullPath) : [fullPath]
  })
}

function routeTestPlacementOffenders(files: string[]): string[] {
  return files
    .filter((file) => TEST_FILE_PATTERN.test(file))
    .filter((file) => {
      const segments = path.relative(ROUTES_DIR, file).split(path.sep)
      const filename = segments.at(-1) ?? ''
      const parentDirectories = segments.slice(0, -1)
      return (
        !filename.startsWith(ROUTER_IGNORED_PREFIX) &&
        !parentDirectories.some((directory) => directory.startsWith(ROUTER_IGNORED_PREFIX))
      )
    })
    .map((file) => path.relative(process.cwd(), file).split(path.sep).join('/'))
    .sort()
}

test('route tests are ignored by the TanStack Router route tree', () => {
  const offenders = routeTestPlacementOffenders(walk(ROUTES_DIR))
  const message =
    'Route tests must live under a directory starting with "-" or have a filename starting with "-", ' +
    'otherwise TanStack Router generates them as app routes. Offending files:\n' +
    (offenders.length > 0 ? offenders.map((file) => `- ${file}`).join('\n') : '(none)')

  expect(offenders, message).toEqual([])
})
