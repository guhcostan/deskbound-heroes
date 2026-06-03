import { test, expect } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const DIR = 'docs/screenshots/playtest'
const BASE = process.env.PLAYTEST_URL ?? 'http://127.0.0.1:1420/'

const richSave = {
  version: 1,
  now: Date.now(),
  gold: 720,
  chestProgress: 7,
  nextItemId: 100,
  heroes: [
    { id: 'guardian', level: 4, xp: 12, hp: 135, skillCooldown: 3, attackTimer: 1, unlocked: true, skillPoints: 2 },
    { id: 'sharpshot', level: 4, xp: 18, hp: 82, skillCooldown: 2, attackTimer: 1, unlocked: true, skillPoints: 0 },
    { id: 'oracle', level: 4, xp: 9, hp: 95, skillCooldown: 2, attackTimer: 1, unlocked: true, skillPoints: 0 },
    { id: 'brawler', level: 1, xp: 0, hp: 150, skillCooldown: 3, attackTimer: 1, unlocked: false, skillPoints: 0 },
    { id: 'mystic', level: 1, xp: 0, hp: 88, skillCooldown: 3, attackTimer: 1, unlocked: false, skillPoints: 0 },
    { id: 'sentinel', level: 1, xp: 0, hp: 90, skillCooldown: 3, attackTimer: 1, unlocked: false, skillPoints: 0 },
  ],
  monsters: [
    { instanceId: 'test-slime', id: 'mossling', name: 'Musguinho', hp: 90, maxHp: 90, attack: 7, attackTimer: 1.2 },
    { instanceId: 'test-goblin', id: 'thorn_imp', name: 'Diabrete Espinho', hp: 110, maxHp: 110, attack: 9, attackTimer: 1.5 },
  ],
  inventory: [
    { id: 'rare-sword', name: 'Lamina RARE', slot: 'weapon', rarity: 'rare', level: 8, power: 54, value: 120 },
    { id: 'epic-armor', name: 'Peitoral EPIC', slot: 'armor', rarity: 'epic', level: 8, power: 68, value: 180 },
    { id: 'rare-boots', name: 'Botas RARE', slot: 'boots', rarity: 'rare', level: 8, power: 41, value: 90 },
    ...Array.from({ length: 9 }, (_, index) => ({
      id: `common-${index}`,
      name: 'Anel COMMON',
      slot: 'ring',
      rarity: 'common',
      level: 1,
      power: 3,
      value: 5,
    })),
  ],
  equipped: { guardian: {}, sharpshot: {}, oracle: {}, brawler: {}, mystic: {}, sentinel: {} },
  formation: ['guardian', 'sharpshot', 'oracle'],
  skillRanks: {},
  sigilRanks: {},
  monsterKills: {},
  petsUnlocked: [],
  achievements: [],
  zone: { act: 1, zone: 4, difficulty: 'normal', kills: 5 },
  unlocks: { autoOpenChest: false, offlineMinutes: 20, heroSlots: 3 },
  events: [],
  log: ['Playtest save loaded.'],
}

test.beforeAll(() => {
  mkdirSync(DIR, { recursive: true })
})

test('full game playtest', async ({ page }) => {
  test.setTimeout(120_000)
  const issues = []
  const consoleLog = []
  page.on('console', (m) => consoleLog.push(`${m.type()}: ${m.text()}`))
  page.on('pageerror', (e) => issues.push(`pageerror: ${e.message}`))

  await page.addInitScript((save) => {
    localStorage.setItem('deskbound-heroes-save-v1', JSON.stringify(save))
  }, richSave)

  // --- Boot: mini ---
  await page.setViewportSize({ width: 720, height: 180 })
  await page.goto(BASE)
  await page.waitForSelector('#game-canvas[data-ready="true"]', { timeout: 25_000 })
  await page.waitForTimeout(1500)
  await page.screenshot({ path: `${DIR}/01-boot-mini.png`, fullPage: true })
  await page.locator('#game-strip').screenshot({ path: `${DIR}/01b-strip-mini.png` })

  const canvas = page.locator('#game-canvas canvas')
  await expect(canvas).toBeVisible()
  const canvasBox = await canvas.boundingBox()
  if (!canvasBox || canvasBox.height < 150) {
    issues.push(`Canvas mini height too small: ${canvasBox?.height}`)
  }

  // HUD readable
  await expect(page.locator('#gold')).toBeVisible()
  await expect(page.locator('#zone')).toBeVisible()
  await expect(page.locator('#chest')).toBeVisible()

  // --- Open manager ---
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.waitForTimeout(500)
  await page.setViewportSize({ width: 1280, height: 760 })
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${DIR}/02-manager-open.png`, fullPage: true })

  const stripY = (await page.locator('#game-strip').boundingBox())?.y ?? 0
  if (stripY < 400) issues.push(`Battle strip too high in manager (y=${stripY})`)

  // --- Each window ---
  for (const [id, file] of [
    ['status', '03-status'],
    ['hero', '04-hero'],
    ['portal', '05-portal'],
    ['sigils', '06-sigils'],
    ['log', '07-log'],
  ]) {
    const toggle = page.locator(`[data-toggle-window="${id}"]`)
    const panel = page.locator(`[data-window="${id}"]`)
    if (!(await panel.evaluate((el) => el.classList.contains('is-open')))) {
      await toggle.click()
    }
    await panel.scrollIntoViewIfNeeded()
    await page.waitForTimeout(300)
    await panel.screenshot({ path: `${DIR}/${file}.png` })
  }

  // --- Hero verbs ---
  const heroWindow = page.locator('[data-window="hero"]')
  if (!(await heroWindow.evaluate((el) => el.classList.contains('is-open')))) {
    await page.locator('[data-toggle-window="hero"]').click()
  }
  await heroWindow.scrollIntoViewIfNeeded()
  await page.locator('#hero-picker [data-hero="sharpshot"]').click()
  await page.locator('#inventory [data-item-id="rare-sword"]').click({ timeout: 5000 })
  await page.locator('#equip').click()
  await expect(page.locator('#equipment')).toContainText('Lamina', { timeout: 5000 })
  await page.getByRole('button', { name: 'Formacao' }).click()
  await page.waitForTimeout(300)
  await page.locator('[data-window="hero"]').screenshot({ path: `${DIR}/08-hero-formation.png` })
  await page.getByRole('button', { name: 'Ficha' }).click()

  // --- Portal verbs ---
  const portal = page.locator('[data-window="portal"]')
  if (!(await portal.evaluate((el) => el.classList.contains('is-open')))) {
    await page.locator('[data-toggle-window="portal"]').click()
  }
  await portal.scrollIntoViewIfNeeded()
  await page.locator('[data-difficulty="heroic"]').click()
  await page.getByRole('button', { name: '2-2' }).click()
  await page.getByRole('button', { name: 'Desafiar chefe' }).click()
  await expect(page.locator('#zone')).toContainText('heroic', { timeout: 3000 })
  await portal.screenshot({ path: `${DIR}/09-portal-heroic.png` })

  // --- Sigils / forge ---
  const sigils = page.locator('[data-window="sigils"]')
  if (!(await sigils.evaluate((el) => el.classList.contains('is-open')))) {
    await page.getByRole('button', { name: 'Sigils' }).click()
  }
  await page.locator('#melt').click({ force: true })
  await page.locator('#transmute').click({ force: true })
  await page.locator('[data-sigil="gold-1"]').click({ force: true })
  await page.waitForTimeout(500)

  // --- Settings drawer ---
  await page.locator('.settings-drawer summary').click()
  await page.waitForTimeout(200)
  await page.screenshot({ path: `${DIR}/10-settings-open.png`, fullPage: true })

  // --- Motion off ---
  await page.getByRole('button', { name: /Motion:/ }).click()
  await page.waitForTimeout(400)

  // --- Combat strip after actions ---
  await page.locator('#game-strip').screenshot({ path: `${DIR}/11-strip-after-actions.png` })
  await page.waitForTimeout(2000)
  await page.locator('#game-canvas').screenshot({ path: `${DIR}/12-canvas-combat-idle.png` })

  // --- Back to mini ---
  await page.getByRole('button', { name: 'Mini' }).first().click()
  await page.setViewportSize({ width: 720, height: 180 })
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${DIR}/13-back-mini.png`, fullPage: true })

  // --- Fresh save boot ---
  await page.evaluate(() => localStorage.removeItem('deskbound-heroes-save-v1'))
  await page.reload()
  await page.waitForSelector('#game-canvas[data-ready="true"]', { timeout: 25_000 })
  await page.setViewportSize({ width: 720, height: 180 })
  await page.waitForTimeout(1200)
  await page.screenshot({ path: `${DIR}/14-fresh-save-mini.png`, fullPage: true })

  // --- Mobile viewport ---
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${DIR}/15-mobile-manager.png`, fullPage: true })

  const errors = consoleLog.filter((line) => line.startsWith('error:') || line.includes('pageerror'))
  if (errors.length) issues.push(...errors)

  if (issues.length) {
    console.log('PLAYTEST_ISSUES\n' + issues.join('\n'))
  }

  expect(issues, issues.join('\n')).toEqual([])
})
