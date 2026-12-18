import { chromium } from 'playwright'

const BASE = 'http://localhost:4173'
const OUT = 'screenshots'
const browser = await chromium.launch()
const errors = []

async function newPage(viewport) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2 })
  const page = await context.newPage()
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.on('pageerror', (err) => errors.push(String(err)))
  return { context, page }
}

async function shot(page, name, fullPage = false) {
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage })
  console.log('saved', name)
}

// ── Desktop pass ──
const { context, page } = await newPage({ width: 1440, height: 900 })

// Welcome screen
await page.goto(BASE + '/', { waitUntil: 'networkidle' })
await shot(page, '01-welcome')

// Explore demo
await page.getByRole('button', { name: /Explore demo/i }).click()
await page.waitForURL(BASE + '/')
await page.getByText('Good evening').or(page.getByText('Good morning')).first().waitFor().catch(() => {})
await page.waitForSelector('text=Dashboard', { timeout: 10000 }).catch(() => {})
await shot(page, '02-dashboard')

// Garage
await page.goto(BASE + '/garage', { waitUntil: 'networkidle' })
await shot(page, '03-garage')

// Vehicle detail — Overview (default)
await page.goto(BASE + '/garage', { waitUntil: 'networkidle' })
await page.getByText('Black Magic').first().click()
await page.waitForURL(/\/garage\/[^/]+/)
await shot(page, '04-vehicle-overview')

// Services tab
await page.getByRole('button', { name: /Services/i }).first().click()
await page.waitForURL(/tab=services/)
await shot(page, '05-services')

// Reminders tab
await page.getByRole('button', { name: /Reminders/i }).first().click()
await page.waitForURL(/tab=reminders/)
await shot(page, '06-reminders')

// Fuel tab
await page.getByRole('button', { name: /Fuel & expenses/i }).first().click()
await page.waitForURL(/tab=fuel/)
await shot(page, '07-fuel')

// Stats tab
await page.getByRole('button', { name: /Stats/i }).first().click()
await page.waitForURL(/tab=stats/)
await page.waitForTimeout(800)
await shot(page, '08-stats')

// Export tab
await page.getByRole('button', { name: /Export/i }).first().click()
await page.waitForURL(/tab=export/)
await shot(page, '09-export')

// Odometer modal
await page.goto(BASE + '/garage', { waitUntil: 'networkidle' })
await page.getByText('Black Magic').first().click()
await page.waitForURL(/\/garage\/[^/]+/)
await page.getByRole('button', { name: /Update odometer/i }).first().click()
await page.waitForSelector('text=Update odometer')
await shot(page, '10-odometer-modal')
await page.getByRole('button', { name: /Cancel/i }).click()

// Settings
await page.goto(BASE + '/settings', { waitUntil: 'networkidle' })
await shot(page, '11-settings')

await context.close()

// ── Mobile pass ──
const { context: mctx, page: mpage } = await newPage({ width: 390, height: 844 })
await mpage.goto(BASE + '/', { waitUntil: 'networkidle' })
await mpage.getByRole('button', { name: /Explore demo/i }).click()
await mpage.waitForURL(BASE + '/')
await mpage.waitForTimeout(600)
await shot(mpage, '12-mobile-dashboard')
await mpage.goto(BASE + '/garage', { waitUntil: 'networkidle' })
await shot(mpage, '13-mobile-garage')
await mctx.close()

await browser.close()

console.log('\nconsole errors:', errors.length ? errors : 'none')
