import { test, expect } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const SCREENSHOT_DIR = 'docs/screenshots'

const save = {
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
  equipped: {
    guardian: {},
    sharpshot: {},
    oracle: {},
    brawler: {},
    mystic: {},
    sentinel: {},
  },
  formation: ['guardian', 'sharpshot', 'oracle'],
  skillRanks: {},
  sigilRanks: {},
  monsterKills: {},
  petsUnlocked: [],
  achievements: [],
  zone: { act: 1, zone: 4, difficulty: 'normal', kills: 5 },
  unlocks: { autoOpenChest: false, offlineMinutes: 20, heroSlots: 3 },
  events: [],
  log: ['Estado de playtest carregado.', 'Todos os botoes serao exercitados.'],
}

test.beforeAll(() => {
  mkdirSync(SCREENSHOT_DIR, { recursive: true })
})

test('desktop companion flow', async ({ page }) => {
  test.setTimeout(60_000)
  const consoleMessages = []
  page.on('console', (message) => consoleMessages.push(`${message.type()}: ${message.text()}`))
  page.on('pageerror', (error) => consoleMessages.push(`pageerror: ${error.message}`))

  await page.addInitScript((initialSave) => {
    localStorage.setItem('deskbound-heroes-save-v1', JSON.stringify(initialSave))
  }, save)

  await page.setViewportSize({ width: 720, height: 180 })
  await page.goto('http://127.0.0.1:1420/')
  await page.waitForSelector('#game-canvas canvas', { timeout: 15_000 })
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${SCREENSHOT_DIR}/mini-mode.png`, fullPage: true })

  const miniStrip = await page.locator('#game-strip').boundingBox()
  expect(miniStrip?.height).toBeGreaterThan(150)

  await page.setViewportSize({ width: 1280, height: 760 })
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.waitForTimeout(500)

  const stripBox = await page.locator('#game-strip').boundingBox()
  expect(stripBox?.y).toBeGreaterThan(500)

  await page.getByRole('button', { name: 'Status' }).click()
  await page.getByRole('button', { name: 'Portal' }).click()
  await page.getByRole('button', { name: 'Sigils' }).click()
  await page.getByRole('button', { name: 'Log' }).click()
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${SCREENSHOT_DIR}/manager-mode.png`, fullPage: true })

  await page.locator('[data-difficulty="heroic"]').click()
  await page.getByRole('button', { name: 'Desafiar chefe' }).click()
  await page.getByRole('button', { name: '2-2' }).click()
  const heroWindow = page.locator('[data-window="hero"]')
  if (!(await heroWindow.evaluate((el) => el.classList.contains('is-open')))) {
    await page.locator('[data-toggle-window="hero"]').click()
  }
  await heroWindow.scrollIntoViewIfNeeded()
  await page.getByRole('button', { name: 'Atiradora' }).click()
  await page.locator('#inventory [data-item-id="rare-sword"]').click({ timeout: 5000 })
  await expect(page.locator('#equipment')).toContainText('Lamina', { timeout: 3000 })
  await page.locator('#equip').click()
  await page.locator('[data-window="sigils"]').scrollIntoViewIfNeeded()
  await page.locator('#melt').click({ force: true })
  await page.locator('#transmute').click({ force: true })
  await page.locator('[data-sigil="gold-1"]').click({ force: true })
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${SCREENSHOT_DIR}/portal-actions.png`, fullPage: true })

  await expect(page.locator('#zone')).toContainText('heroic')
  await expect(page.locator('#equipment')).toContainText('Lamina')
  expect(consoleMessages.filter((message) => message.includes('error')).join('\n')).toBe('')

  await page.getByRole('button', { name: 'Mini' }).first().click()
  await page.waitForTimeout(800)
  await page.screenshot({ path: `${SCREENSHOT_DIR}/mini-mode-after-actions.png`, fullPage: true })
})
