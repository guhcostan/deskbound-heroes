import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const dir = 'docs/screenshots/audit'
mkdirSync(dir, { recursive: true })

const browser = await chromium.launch()
const page = await browser.newPage()

const port = process.env.AUDIT_PORT ?? '1420'
await page.goto(`http://127.0.0.1:${port}/`)
await page.waitForTimeout(1500)

await page.setViewportSize({ width: 720, height: 180 })
await page.waitForSelector('#game-canvas canvas')
await page.waitForTimeout(800)
await page.locator('#game-strip').screenshot({ path: `${dir}/01-mini-720x180.png` })

await page.getByRole('button', { name: 'Menu' }).click()
await page.waitForTimeout(600)
await page.setViewportSize({ width: 1280, height: 760 })
await page.screenshot({ path: `${dir}/02-manager-full.png`, fullPage: true })

async function openWindow(id) {
  const panel = page.locator(`[data-window="${id}"]`)
  const open = await panel.evaluate((el) => el.classList.contains('is-open'))
  if (!open) await page.locator(`[data-toggle-window="${id}"]`).click()
  await panel.scrollIntoViewIfNeeded()
  return panel
}

await openWindow('portal')
await page.waitForTimeout(400)
await page.locator('[data-window="portal"]').screenshot({ path: `${dir}/03-portal-window.png` })

await openWindow('hero')
await page.waitForTimeout(300)
await page.locator('[data-window="hero"]').screenshot({ path: `${dir}/04-hero-window.png` })

await openWindow('sigils')
await page.waitForTimeout(300)
await page.locator('[data-window="sigils"]').screenshot({ path: `${dir}/05-sigils-window.png` })

await page.locator('#game-strip').screenshot({ path: `${dir}/06-game-strip.png` })

await browser.close()
console.log(`Audit screenshots saved to ${dir}/`)
