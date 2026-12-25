import { test, expect } from '@playwright/test';
import { translations } from '../scripts/home-copy.mjs';
import { lidCopy } from '../scripts/lid.mjs';
import { siteConfig } from '../scripts/site-config.mjs';

const languages = ['en', 'ro', 'ru', 'hu'];
const path = (lang, lid) => (lang === 'en' ? '/' : '/' + lang + '/') +
  (lid ? 'but-close-the-lid-when-flushing/' : '');
const canonical = (lang, lid) => siteConfig.url + path(lang, lid).slice(1);

test('switching languages keeps metadata aligned with the address', async ({ page }) => {
  await page.goto('/');
  for (const lang of ['ru', 'ro', 'hu', 'en']) {
    await page.locator('#language-toggle').click();
    await page.locator('[data-lang="' + lang + '"]').click();
    await expect(page).toHaveTitle(translations[lang].documentTitle);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', canonical(lang, false));
    await expect(page.locator('meta[name=description]')).toHaveAttribute('content', translations[lang].description);
  }
});

test.describe('static discovery', () => {
  test.use({ javaScriptEnabled: false });
  test('sitemap, reciprocal links and translated content work without scripts', async ({ page, request }) => {
    const robots = await request.get('/robots.txt');
    expect(await robots.text()).toContain('Sitemap: ' + siteConfig.url + 'sitemap.xml');
    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.headers()['content-type']).toContain('xml');
    const xml = await sitemap.text();
    const urls = [];
    for (const lang of languages) {
      for (const lid of [false, true]) {
        const url = canonical(lang, lid);
        urls.push(url);
        const response = await page.goto(path(lang, lid));
        expect(response.status()).toBe(200);
        const copy = lid ? lidCopy[lang] : translations[lang];
        await expect(page.locator('.subtitle')).toHaveText(copy.subtitle);
        await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', url);
        await expect(page.locator('link[hreflang=x-default]')).toHaveAttribute('href', canonical('en', lid));
        await expect(page.locator('meta[name=description]')).toHaveAttribute('content', copy.description);
        expect(await page.title()).toContain(copy.documentTitle);
        if (!lid) {
          const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
          expect(schema).toMatchObject({ '@type': 'WebSite', url: siteConfig.url, name: 'Sit the Fuck Down' });
          await expect(page.locator('#qr-image')).toHaveAttribute('alt', copy.qrImageAlt);
          await expect(page.locator('#last-title')).toHaveText(copy.lastTitle);
        }
        for (const code of languages) {
          await expect(page.locator('link[hreflang=' + code + ']')).toHaveAttribute('href', canonical(code, lid));
          const link = page.locator('a[data-lang=' + code + ']');
          expect(await link.evaluate(a => new URL(a.href).pathname)).toBe(path(code, lid));
        }
      }
    }
    expect([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]).sort()).toEqual(urls.sort());
    await page.locator('#language-toggle').click();
    await page.locator('a[data-lang=en]').click();
    await expect(page).toHaveURL(path('en', true));
  });
});
