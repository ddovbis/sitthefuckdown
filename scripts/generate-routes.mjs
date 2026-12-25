import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { siteConfig } from './site-config.mjs';
import { translations } from './home-copy.mjs';
import { renderLid } from './lid.mjs';

const publicRoot = fileURLToPath(new URL('../public/', import.meta.url));
const checkOnly = process.argv.includes('--check');
const languages = Object.keys(translations);
const slug = 'but-close-the-lid-when-flushing/';
const prefix = lang => lang === 'en' ? '' : lang + '/';
const url = (lang, path) => new URL(prefix(lang) + path, siteConfig.url).href;
const urls = [];

function metadata(lang, path) {
  const canonical = url(lang, path);
  urls.push(canonical);
  const links = [`<link rel="canonical" href="${canonical}" />`];
  for (const code of [...languages, 'x-default']) {
    const target = url(code === 'x-default' ? 'en' : code, path);
    links.push(`<link rel="alternate" hreflang="${code}" href="${target}" />`);
  }
  if (!path) {
    const site = {
      '@context': 'https://schema.org', '@type': 'WebSite',
      name: 'Sit the Fuck Down', alternateName: 'sitthefuckdown',
      url: siteConfig.url, inLanguage: languages,
    };
    links.push(`<script type="application/ld+json">${JSON.stringify(site)}</script>`);
  }
  return links.join('\n  ');
}

async function template(name) {
  return (await readFile(new URL(name, import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
}
const homeTemplate = await template('home-template.html');
const lidTemplate = await template('lid-template.html');
const menu = Object.fromEntries(languages.map(code => [code + 'Url', './' + prefix(code)]));
for (const [lang, copy] of Object.entries(translations)) {
  const values = {
    ...copy, ...menu, home: './' + prefix(lang), slogan: copy.slogans[0],
    qr: 'sitthefuckdown-qr' + (lang === 'en' ? '' : '-' + lang),
  };
  const home = homeTemplate
    .replace('{{base}}', lang === 'en' ? '' : '\n  <base href="../" />')
    .replace('{{seo}}', metadata(lang, ''))
    .replace(/{{(\w+)}}/g, (_, key) => {
      if (typeof values[key] !== 'string') throw new Error(`Missing ${lang}.${key}`);
      return values[key].replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
    });
  const dir = join(publicRoot, prefix(lang));
  await emit(join(dir, 'index.html'), home);
  await emit(join(dir, slug, 'index.html'), renderLid(lidTemplate, home, lang, metadata(lang, slug)));
}

await emit(join(publicRoot, 'copy.js'), `// Generated from scripts/home-copy.mjs
const translations = ${JSON.stringify(translations, null, 2)};
`);
await emit(join(publicRoot, 'robots.txt'), `User-agent: *
Allow: /

Sitemap: ${siteConfig.url}sitemap.xml
`);
await emit(join(publicRoot, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(href => '  <url><loc>' + href + '</loc></url>').join('\n')}
</urlset>
`);

async function emit(outputPath, routeHtml) {
  if (checkOnly) {
    let existing;
    try {
      existing = (await readFile(outputPath, 'utf8')).replace(/\r\n/g, '\n');
    } catch {
      console.error(`Missing generated route: ${outputPath}`);
      process.exitCode = 1;
      return;
    }
    if (existing !== routeHtml) {
      console.error(`Stale generated route: ${outputPath}`);
      process.exitCode = 1;
    }
    return;
  }

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, routeHtml, 'utf8');
  console.log(`Generated ${outputPath}`);
}
