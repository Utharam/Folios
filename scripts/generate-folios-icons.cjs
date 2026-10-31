const fs = require('fs')
const path = require('path')
const sharp = require('sharp')

const ROOT = path.resolve(__dirname, '..')
const SVG = path.join(ROOT, 'src/renderer/static/folios-mark.svg')
const OUT = path.join(ROOT, 'src/renderer/public')

async function main() {
  const svg = fs.readFileSync(SVG)
  const jobs = [
    ['icons/folio-180.png', 180],
    ['icons/folio-192.png', 192],
    ['icons/folio-512.png', 512],
    ['icons/folio-maskable-512.png', 512],
    ['favicon.png', 32],
  ]
  for (const [relative, size] of jobs) {
    const target = path.join(OUT, relative)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    await sharp(svg, { density: 768 }).resize(size, size).png().toFile(target)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
