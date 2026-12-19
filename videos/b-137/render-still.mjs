// node render-still.mjs <hand|creature|face> [out.png] [samples] [scale] [camera JSON]
// Borrows three, esbuild and puppeteer from the visualize skill, so nothing is installed here.
import { createRequire } from 'module'
import os from 'os'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'

const here = path.dirname(fileURLToPath(import.meta.url))
const nm = path.join(os.homedir(), '.claude/skills/visualize/node_modules'), req = createRequire(path.join(nm, 'x.js'))
const names = { hand: 'hand-over-cashier', creature: 'creature-full', face: 'creature-face' }
const [shot = 'hand', out = `stills/${names[shot]}.png`, samples = '64', scale = '1', cam = '{}'] = process.argv.slice(2)

const built = await req('esbuild').build({ entryPoints: [path.join(here, 'src/shots.js')], bundle: true, write: false, format: 'iife', minify: true, nodePaths: [nm] })
const pp = req('puppeteer-core')
const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => p && fs.existsSync(p))
const browser = await (pp.default || pp).launch({ executablePath: chrome, headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'], protocolTimeout: 280000 })
try {
  const page = await browser.newPage(), errs = []
  page.on('pageerror', (e) => errs.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 600)) })
  await page.setContent('<body style="margin:0;background:#000"></body>')
  await page.addScriptTag({ content: built.outputFiles[0].text })
  const W = Math.round(1080 * scale), H = Math.round(1920 * scale), t = Date.now()
  const info = await page.evaluate((o) => window.renderStill(o), { shot, W, H, samples: +samples, draft: +scale < 0.8, cam: JSON.parse(cam) })
  const data = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png'))
  const file = path.resolve(here, out)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'))
  console.log(file, `${W}x${H}`, `${((Date.now() - t) / 1e3).toFixed(1)}s`, info, errs.slice(0, 4))
} finally { await browser.close() }
