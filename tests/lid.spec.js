import { test, expect } from '@playwright/test';

const slug = 'but-close-the-lid-when-flushing';
const titles = { en: 'Close the Lid', ro: 'Închide capacul', ru: 'Закрой крышку', hu: 'Hajtsd le a fedelet' };
const langs = Object.keys(titles);
const home = lang => lang === 'en' ? '/' : `/${lang}/`;
const article = lang => `${home(lang)}${slug}/`;

test('homepage invitation opens the lid page in each language', async ({ page }) => {
  for (const lang of langs) {
    await page.goto(home(lang));
    const link = page.locator('.next-step a');
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', article(lang));
    await link.click();
    await expect(page).toHaveURL(new RegExp(`/${lang === 'en' ? '' : `${lang}/`}${slug}/$`));
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('h1')).toHaveText(titles[lang]);
    for (const selector of ['.hero-top', '.throne', '.cards', '.last-argument figure img', '#pledge', '.back-link']) {
      await expect(page.locator(selector)).toBeVisible();
    }
    const pledge = page.locator('#pledge');
    const original = await pledge.innerText();
    await pledge.click();
    await expect(pledge).not.toHaveText(original);
    await expect(pledge).toBeDisabled();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('h1')).toHaveText(titles[lang]);
  }
});

test('lid page language picker navigates, supports browser history, and returns to matching home', async ({ page }) => {
  await page.goto(article('en'));
  await page.locator('#language-toggle').click();
  await page.locator('[data-lang="ro"]').click();
  await expect(page).toHaveURL(new RegExp(`/ro/${slug}/$`));
  await expect(page.locator('html')).toHaveAttribute('lang', 'ro');
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`/${slug}/$`));
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.locator('.back-link').click();
  await expect(page).toHaveURL('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('lid page stays within viewport and its illustration loads at desktop and mobile widths', async ({ page }) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const lang of langs) {
      await page.goto(article(lang));
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${lang} at ${width}px`).toBe(true);
      const image = page.locator('.last-argument figure img');
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate(node => node.naturalWidth)).toBeGreaterThan(0);
      const badge = await page.locator('.badge').boundingBox();
      const toggle = await page.locator('#language-toggle').boundingBox();
      expect(Math.abs(badge.x + badge.width / 2 - width / 2)).toBeLessThan(1);
      expect(toggle.x - badge.x - badge.width).toBeGreaterThanOrEqual(8);
      const back = page.locator('.back-link');
      expect(await back.evaluate(a => new URL(a.href).pathname)).toBe(home(lang));
    }
  }
});

test('direct links redirect with their query and serve both WebP sizes', async ({ request, page }) => {
  for (const lang of langs) {
    const path = article(lang);
    const response = await request.get(path.slice(0, -1) + '?lang=hu', { maxRedirects: 0 });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe(path + '?lang=hu');
  }
  await page.goto('/' + slug);
  await expect(page).toHaveURL(article('en'));
  await page.goto(article('en') + '?lang=hu');
  await expect(page).toHaveURL(article('hu'));
  for (const size of [600, 1200]) {
    const response = await request.get('/plume-' + size + '.webp');
    expect(response.headers()['content-type']).toBe('image/webp');
  }
});
