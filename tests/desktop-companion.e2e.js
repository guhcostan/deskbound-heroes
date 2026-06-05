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
    { id: 'guardian', level: 4, xp: 12, hp: 135, skillCooldown: 3, attackTimer: 1, unlocked: true },
    { id: 'sharpshot', level: 4, xp: 18, hp: 82, skillCooldown: 2, attackTimer: 1, unlocked: true },
    { id: 'oracle', level: 4, xp: 9, hp: 95, skillCooldown: 2, attackTimer: 1, unlocked: true },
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
  equipped: { guardian: {}, sharpshot: {}, oracle: {} },
  zone: { act: 1, zone: 4, difficulty: 'normal', kills: 5 },
  unlocks: { autoOpenChest: false, offlineMinutes: 20, heroSlots: 3 },
  events: [],
  log: ['Estado de playtest carregado.', 'Todos os botoes serao exercitados.'],
}

test.beforeAll(() => {
  mkdirSync(SCREENSHOT_DIR, { recursive: true })
})

test('desktop companion flow', async ({ page }) => {
  const consoleMessages = []
  page.on('console', (message) => consoleMessages.push(`${message.type()}: ${message.text()}`))
  page.on('pageerror', (error) => consoleMessages.push(`pageerror: ${error.message}`))

  await page.addInitScript((initialSave) => {
    localStorage.setItem('deskbound-heroes-save-v1', JSON.stringify(initialSave))
  }, save)

  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('http://127.0.0.1:1420/')
  await page.waitForTimeout(1200)
  await page.screenshot({ path: `${SCREENSHOT_DIR}/mini-mode.png`, fullPage: true })

  const stripBox = await page.locator('#game-strip').boundingBox()
  expect(stripBox?.y).toBeGreaterThan(500)

  await page.getByRole('button', { name: 'Menu' }).click()
  await page.waitForTimeout(500)

  await page.getByRole('button', { name: 'Status' }).click()
  await page.getByRole('button', { name: 'Portal' }).click()
  await page.getByRole('button', { name: 'Sigils' }).click()
  await page.getByRole('button', { name: 'Log' }).click()
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${SCREENSHOT_DIR}/manager-mode.png`, fullPage: true })

  await page.getByRole('button', { name: 'Heroic' }).click()
  await page.getByRole('button', { name: 'Desafiar chefe' }).click()
  await page.getByRole('button', { name: '2-2' }).click()
  await page.getByRole('button', { name: 'Atiradora' }).click()
  await page.locator('[data-item-id="rare-sword"]').click()
  await page.getByRole('button', { name: 'Equipar melhores' }).click()
  await page.getByRole('button', { name: 'Fundir comuns' }).click()
  await page.getByRole('button', { name: 'Transmutar comum' }).click()
  await page.getByRole('button', { name: /ouro/ }).first().click()
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${SCREENSHOT_DIR}/portal-actions.png`, fullPage: true })

  await expect(page.locator('#zone')).toContainText('heroic')
  await expect(page.locator('#equipment')).toContainText('Lamina')
  expect(consoleMessages.filter((message) => message.includes('error')).join('\n')).toBe('')

  await page.getByRole('button', { name: 'Mini' }).first().click()
  await page.waitForTimeout(800)
  await page.screenshot({ path: `${SCREENSHOT_DIR}/mini-mode-after-actions.png`, fullPage: true })
})

test('remaining controls: strip click, pin, close, portal nav, normal mode, reset', async ({ page }) => {
  const consoleMessages = []
  page.on('console', (message) => consoleMessages.push(`${message.type()}: ${message.text()}`))
  page.on('pageerror', (error) => consoleMessages.push(`pageerror: ${error.message}`))

  await page.addInitScript((initialSave) => {
    localStorage.setItem('deskbound-heroes-save-v1', JSON.stringify(initialSave))
  }, save)

  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('http://127.0.0.1:1420/')
  await page.waitForTimeout(500)

  await page.locator('#game-strip').click()
  await expect(page.locator('#shell')).not.toHaveClass(/is-mini/)

  await page.getByRole('button', { name: 'Fixar: off' }).click()
  await expect(page.getByRole('button', { name: 'Fixar: on' })).toBeVisible()
  await expect(page.locator('#shell')).toHaveClass(/is-pinned/)
  await page.getByRole('button', { name: 'Fixar: on' }).click()
  await expect(page.getByRole('button', { name: 'Fixar: off' })).toBeVisible()

  await page.getByRole('button', { name: 'Status' }).click()
  await page.getByRole('button', { name: 'Fechar Status' }).click()
  await expect(page.locator('[data-window="status"]')).not.toHaveClass(/is-open/)

  await page.getByRole('button', { name: 'Portal' }).click()
  await page.getByRole('button', { name: 'Heroic' }).click()
  await expect(page.locator('#zone')).toContainText('heroic')
  await page.getByRole('button', { name: 'Normal' }).click()
  await expect(page.locator('#zone')).toContainText('normal')

  await page.getByRole('button', { name: 'Proxima zona' }).click()
  await expect(page.locator('#zone')).toContainText('1-5')
  await page.getByRole('button', { name: 'Zona anterior' }).click()
  await expect(page.locator('#zone')).toContainText('1-4')

  await page.getByRole('button', { name: 'Reset' }).click()
  await expect(page.locator('#gold')).toHaveText('0')
  await expect(page.locator('#zone')).toContainText('1-1 normal')
  await expect(page.locator('#inventory')).toBeEmpty()
  await expect(page.locator('#shell')).not.toHaveClass(/is-pinned/)

  expect(consoleMessages.filter((message) => message.includes('error')).join('\n')).toBe('')
})
