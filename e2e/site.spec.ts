import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { verifiedDate } from '../src/content'

interface HydroPayload {
  page_views?: Array<{
    context?: Record<string, string>
    page: string
    title: string
  }>
  events?: Array<{
    context?: Record<string, string>
    page: string
    title: string
    type: string
  }>
}

async function interceptAnalytics(
  page: Page,
  payloads: HydroPayload[] = [],
) {
  await page.route('https://collector.githubapp.com/**', async (route) => {
    payloads.push(route.request().postDataJSON() as HydroPayload)
    await route.fulfill({ status: 204 })
  })

  return payloads
}

test('supports the guided surface workflow', async ({ page }) => {
  await interceptAnalytics(page)
  await page.goto('./')

  await expect(
    page.getByRole('heading', {
      name: /secure github copilot agents/i,
      level: 1,
    }),
  ).toBeVisible()

  await page.getByLabel('Copilot surface').selectOption('cloud')

  await expect(
    page.getByRole('heading', { name: 'Secure Copilot in the cloud' }),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Set enterprise permissions' }),
  ).toBeVisible()
  const table = page.getByRole('table', { name: /compare controls/i })
  await expect(table.getByRole('columnheader')).toHaveCount(6)
  await expect(table.getByRole('columnheader', { name: /cloud.*selected/i })).toHaveCount(2)
  const scroll = page.getByRole('region', { name: /control comparison,/i })
  await scroll.scrollIntoViewIfNeeded()
  await scroll.focus()
  await expect(scroll).toBeFocused()
  await expect(table.getByRole('columnheader', { name: /cloud sandbox/i })).toBeInViewport()
  await page.getByLabel('Copilot surface').selectOption('cli')
  await expect(table.getByRole('columnheader', { name: /local cli/i })).toBeInViewport()
  await expect(page.getByRole('link', { name: /secure copilot in the cloud/i })).toHaveCount(0)

  await page.getByRole('button', { name: 'Untrusted instructions' }).click()
  await expect(
    page.getByText(/contains instructions designed to redirect the agent/i),
  ).toBeVisible()
})

test('publishes complete search and sharing metadata', async ({ page, request }) => {
  await interceptAnalytics(page)
  await page.goto('./')

  await expect(page).toHaveTitle(
    'Secure GitHub Copilot Agents | Enterprise Security Guide',
  )
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://guigui42.github.io/secure-copilot-agents/',
  )
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    /secure GitHub Copilot coding agents/i,
  )
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /social-card\.png$/,
  )
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    'content',
    'summary_large_image',
  )
  const structuredData = await page
    .locator('script[type="application/ld+json"]')
    .textContent()
  expect(JSON.parse(structuredData ?? '{}')).toMatchObject({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    dateModified: verifiedDate,
  })
  await expect(page.getByText(`Verified against GitHub Docs and Changelog on ${verifiedDate}`)).toBeVisible()

  const robots = await request.get('./robots.txt')
  expect(robots.ok()).toBe(true)
  expect(await robots.text()).toContain(
    'Sitemap: https://guigui42.github.io/secure-copilot-agents/sitemap.xml',
  )

  const sitemap = await request.get('./sitemap.xml')
  expect(sitemap.ok()).toBe(true)
  const xml = await sitemap.text()
  expect(xml).toContain(`<lastmod>${verifiedDate}</lastmod>`)
  expect(xml).toContain(
    '<loc>https://guigui42.github.io/secure-copilot-agents/</loc>',
  )
})

test('has no detectable WCAG A or AA violations', async ({ page }) => {
  await interceptAnalytics(page)
  await page.goto('./')

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()

  expect(
    results.violations,
    JSON.stringify(results.violations, null, 2),
  ).toEqual([])
})

test('keeps horizontal scrolling inside the comparison', async ({ page, isMobile }) => {
  await interceptAnalytics(page)
  await page.goto('./')

  await expect(page.getByRole('table')).toBeVisible()
  for (const width of isMobile ? [320, 375, 412] : [768, 900, 1280]) {
    await page.setViewportSize({ width, height: 850 })
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow, `Page overflow at ${width}px`).toBe(0)
  }
})

test('publishes one page view and batches controlled interactions', async ({
  context,
  page,
}) => {
  const payloads = await interceptAnalytics(page)

  await page.goto('./')
  await page.getByLabel('Copilot surface').selectOption('cloud')

  await expect.poll(
    () => payloads.flatMap((payload) => payload.events ?? []).length,
  ).toBe(1)

  const pageViews = payloads.flatMap((payload) => payload.page_views ?? [])
  const events = payloads.flatMap((payload) => payload.events ?? [])

  expect(pageViews).toHaveLength(1)
  expect(pageViews[0]).toMatchObject({
    context: {
      site: 'secure-copilot-agents',
    },
    title: 'Secure GitHub Copilot Agents | Enterprise Security Guide',
  })
  expect(events).toEqual([
    expect.objectContaining({
      context: {
        action: 'change',
        category: 'filter',
        label: 'surface:cloud',
        site: 'secure-copilot-agents',
      },
      type: 'secure_copilot_agents.interaction',
    }),
  ])

  const cookies = await context.cookies()
  expect(cookies).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        name: '_octo',
        sameSite: 'Lax',
        secure: true,
      }),
    ]),
  )
})
