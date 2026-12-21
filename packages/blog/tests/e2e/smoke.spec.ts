import { test, expect } from '@playwright/test'

// ---------------------------------------------------------------------------
// Home & i18n
// ---------------------------------------------------------------------------

test('home loads with correct lang and hero', async ({ page }) => {
  await page.goto('en/', { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('h1')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  await expect(page.locator('h1')).toContainText('Neptu Blog Theme')
})

test('root renders locale selector without redirecting', async ({ page }) => {
  await page.goto('', { waitUntil: 'domcontentloaded' })

  // The root page deliberately shows a locale selector instead of redirecting,
  // so every locale remains crawlable by search engines.
  await expect(page.locator('.locale-selector')).toBeVisible()
  await expect(page.locator('.locale-selector__link')).toHaveCount(2)
  expect(page.url()).not.toMatch(/\/en\//)
})

// ---------------------------------------------------------------------------
// Post list & pagination
// ---------------------------------------------------------------------------

test('recent posts page loads', async ({ page }) => {
  await page.goto('en/recent/1', { waitUntil: 'domcontentloaded' })
  await expect(page).toHaveTitle(/Recent/)
  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { level: 1, name: 'Recent' })).toBeVisible()
  await expect(main.getByRole('article').first().getByRole('heading', { level: 2 })).toBeVisible()
})

// ---------------------------------------------------------------------------
// Individual post
// ---------------------------------------------------------------------------

test('post page loads with content and JSON-LD', async ({ page }) => {
  await page.goto('en/posts/frontmatter', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('h1')).toContainText('All frontmatter fields')

  const jsonLd = await page.locator('script[type="application/ld+json"]').textContent()
  expect(jsonLd).toBeTruthy()
  expect(jsonLd).toContain('BlogPosting')
})

// ---------------------------------------------------------------------------
// Static pages
// ---------------------------------------------------------------------------

test('about page loads', async ({ page }) => {
  await page.goto('en/pages/about', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('h1')).toContainText('About this demo')
})

// ---------------------------------------------------------------------------
// Taxonomy / archive pages
// ---------------------------------------------------------------------------

test('tags page loads', async ({ page }) => {
  await page.goto('en/tags/', { waitUntil: 'domcontentloaded' })
  await expect(page).toHaveTitle(/Tags/)
  await expect(page.locator('main').getByText('guide').first()).toBeVisible()
})

test('categories page loads', async ({ page }) => {
  await page.goto('en/categories/', { waitUntil: 'domcontentloaded' })
  await expect(page).toHaveTitle(/Categories/)
  await expect(page.locator('main').getByText('Configuration').first()).toBeVisible()
})

test('a category lists its posts', async ({ page }) => {
  await page.goto('en/categories/configuration/1', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('h1')).toContainText('Configuration')
  await expect(page.locator('main a').first()).toBeVisible()
})

// The chip in a post footer must reach the generated route — a mismatch between
// the frontmatter slug and the route slug would 404 here.
test('post category chip links to a real category page', async ({ page }) => {
  await page.goto('en/posts/categories-and-tags', { waitUntil: 'domcontentloaded' })
  const crumb = page.locator('nav[aria-label="Breadcrumb"] a').last()
  await expect(crumb).toBeVisible()
  await crumb.click()
  await expect(page.locator('h1')).toContainText('Writing')
})

test('authors page loads', async ({ page }) => {
  await page.goto('en/authors/', { waitUntil: 'domcontentloaded' })
  await expect(page).toHaveTitle(/Authors/)
  await expect(page.getByText('Ivan K')).toBeVisible()
})

test('archive page loads', async ({ page }) => {
  await page.goto('en/archive/', { waitUntil: 'domcontentloaded' })
  await expect(page).toHaveTitle(/Date|Archive/)
  await expect(page.locator('main').getByText('2026', { exact: true })).toBeVisible()
})

// ---------------------------------------------------------------------------
// SEO meta
// ---------------------------------------------------------------------------

test('canonical link present', async ({ page }) => {
  await page.goto('en/posts/frontmatter', { waitUntil: 'domcontentloaded' })
  const canonical = page.locator('link[rel="canonical"]')
  await expect(canonical).toHaveAttribute('href', /canonical-url/)
})

test('alternate hreflang links present', async ({ page }) => {
  await page.goto('en/', { waitUntil: 'domcontentloaded' })
  const alternates = await page.locator('link[rel="alternate"]').all()
  expect(alternates.length).toBeGreaterThanOrEqual(1)
})

test('RSS feed link in head', async ({ page }) => {
  await page.goto('en/', { waitUntil: 'domcontentloaded' })
  const rss = page.locator('link[type="application/rss+xml"]').first()
  await expect(rss).toHaveAttribute('href', /feed\.rss/)
})

// ---------------------------------------------------------------------------
// Feed files
// ---------------------------------------------------------------------------

test('RSS feed is valid XML', async ({ request }) => {
  const response = await request.get('en/feed.rss')
  expect(response.status()).toBe(200)
  const body = await response.text()
  expect(body).toContain('<rss')
  expect(body).toContain('<channel>')
})
