import { test, expect } from '@playwright/test'
import { playtestSave } from './fixtures/playtest-save.js'

async function bootMini(page) {
  await page.addInitScript((save) => {
    localStorage.setItem('deskbound-heroes-save-v1', JSON.stringify(save))
  }, playtestSave)
  await page.setViewportSize({ width: 720, height: 180 })
  await page.goto('/')
  await page.waitForSelector('#game-canvas[data-ready="true"]', { timeout: 25_000 })
  await page.evaluate(() => document.documentElement.classList.add('reduced-motion'))
  await page.waitForTimeout(600)
}

test.describe('visual regression', () => {
  test('mini boot game strip', async ({ page }) => {
    await bootMini(page)
    await expect(page.locator('#game-strip')).toHaveScreenshot('mini-boot-strip.png')
  })

  test('manager with game strip', async ({ page }) => {
    await bootMini(page)
    await page.getByRole('button', { name: 'Menu' }).click()
    await page.setViewportSize({ width: 1280, height: 760 })
    await page.waitForTimeout(500)
    await expect(page.locator('#game-strip')).toHaveScreenshot('manager-game-strip.png')
  })

  test('portal window panel', async ({ page }) => {
    await bootMini(page)
    await page.getByRole('button', { name: 'Menu' }).click()
    await page.setViewportSize({ width: 1280, height: 760 })
    await page.waitForTimeout(400)
    const portal = page.locator('[data-window="portal"]')
    if (!(await portal.evaluate((el) => el.classList.contains('is-open')))) {
      await page.locator('[data-toggle-window="portal"]').click()
    }
    await portal.scrollIntoViewIfNeeded()
    await page.waitForTimeout(300)
    await expect(portal).toHaveScreenshot('portal-window.png')
  })
})
