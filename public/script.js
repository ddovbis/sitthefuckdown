const line = document.querySelector('#line');
const more = document.querySelector('#more');
const pledge = document.querySelector('#pledge');
const microcopy = document.querySelector('#microcopy');
const qrImage = document.querySelector('#qr-image');
const qrPreviewLink = document.querySelector('#qr-preview-link');
const qrPngDownload = document.querySelector('#qr-download-png');
const qrSvgDownload = document.querySelector('#qr-download-svg');
const siteRootUrl = new URL('./', document.currentScript.src);

function languageFromLocation() {
  const route = window.location.pathname.match(/(?:^|\/)(ro|ru|hu)(?:\/index\.html)?\/?$/)?.[1];
  if (route) return route;
  const requested = new URLSearchParams(window.location.search).get('lang');
  return Object.hasOwn(translations, requested) ? requested : 'en';
}

let currentLang = languageFromLocation();
let index = 0;
let pledged = false;

function t() {
  return translations[currentLang];
}

function quoted(text) {
  return `“${text}”`;
}

function setUnbrokenHyphenatedText(node, text) {
  // Keep words such as “Așază-te” and “QR-код” intact without changing the copy.
  const parts = text.split(/([^\s]+-[^\s]+)/u);
  node.replaceChildren(...parts.map((part, index) => {
    if (index % 2 === 0) return document.createTextNode(part);
    const word = document.createElement('span');
    word.className = 'unbroken-word';
    word.textContent = part;
    return word;
  }));
}

function applyLanguage() {
  const copy = t();
  document.documentElement.lang = copy.lang;
  document.title = copy.documentTitle;
  document.querySelector('meta[name="description"]').content = copy.description;
  const alternate = document.querySelector('link[hreflang="' + currentLang + '"]');
  document.querySelector('link[rel="canonical"]').href = alternate.href;

  document.querySelectorAll('[data-i18n]').forEach((node) => {
    const key = node.dataset.i18n;
    if (!copy[key]) return;
    if (key === 'qrTitle' || key === 'medical') setUnbrokenHyphenatedText(node, copy[key]);
    else node.textContent = copy[key];
  });

  document.querySelectorAll('[data-i18n-alt]').forEach((node) => {
    const key = node.dataset.i18nAlt;
    if (copy[key]) node.alt = copy[key];
  });

  document.querySelectorAll('[data-i18n-aria-label]').forEach((node) => {
    const key = node.dataset.i18nAriaLabel;
    if (copy[key]) node.setAttribute('aria-label', copy[key]);
  });

  document.querySelectorAll('[data-i18n-title]').forEach((node) => {
    node.title = copy[node.dataset.i18nTitle];
  });

  const home = currentLang === 'en' ? routeBasePath() : routeBasePath() + currentLang + '/';
  document.querySelector('.next-step a').href = home + 'but-close-the-lid-when-flushing/';
  document.querySelector('#language-code').textContent = copy.languageCode;
  document.querySelector('#language-options').querySelectorAll('[data-lang]').forEach((button) => {
    button.classList.toggle('active', button.dataset.lang === currentLang);
  });

  const qrStem = currentLang === 'en' ? 'sitthefuckdown-qr' : `sitthefuckdown-qr-${currentLang}`;
  const pngUrl = new URL(`${qrStem}.png`, siteRootUrl).href;
  const svgUrl = new URL(`${qrStem}.svg`, siteRootUrl).href;
  qrImage.src = pngUrl;
  qrPreviewLink.href = pngUrl;
  qrPngDownload.href = pngUrl;
  qrSvgDownload.href = svgUrl;

  pledge.textContent = pledged ? copy.pledgeDone : copy.cta;
  microcopy.textContent = pledged ? copy.pledges[0] : copy.microcopy;
  index = index % copy.slogans.length;
  setUnbrokenHyphenatedText(line, quoted(copy.slogans[index]));
}

function nextSlogan() {
  const slogans = t().slogans;
  index = (index + 1) % slogans.length;
  const fadeOut = line.animate([
    { opacity: 1, transform: 'translateY(0)' },
    { opacity: 0, transform: 'translateY(8px)' }
  ], { duration: 130, easing: 'ease-out' });

  fadeOut.onfinish = () => {
    setUnbrokenHyphenatedText(line, quoted(slogans[index]));
    line.animate([
      { opacity: 0, transform: 'translateY(-8px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ], { duration: 180, easing: 'ease-out' });
  };
}

function routeBasePath() {
  const basePath = siteRootUrl.pathname;
  return basePath.endsWith('/') ? basePath : `${basePath}/`;
}

function selectLanguage(lang, { updateUrl = false, persist = false } = {}) {
  currentLang = Object.hasOwn(translations, lang) ? lang : 'en';
  if (persist) {
    try { localStorage.setItem('stfd-language', currentLang); } catch {}
  }
  pledged = false;
  document.querySelector('#language-menu').classList.remove('open');
  document.querySelector('#language-toggle').setAttribute('aria-expanded', 'false');
  if (updateUrl) {
    const root = routeBasePath();
    const route = currentLang === 'en' ? root : `${root}${currentLang}/`;
    history.pushState({ lang: currentLang }, '', route);
  }
  applyLanguage();
}

more.addEventListener('click', nextSlogan);
pledge.addEventListener('click', () => {
  const copy = t();
  pledged = true;
  microcopy.textContent = copy.pledges[Math.floor(Math.random() * copy.pledges.length)];
  pledge.textContent = copy.pledgeDone;
});
setupLanguageMenu(lang => selectLanguage(lang, { updateUrl: true, persist: true }));
window.addEventListener('popstate', () => selectLanguage(languageFromLocation()));

applyLanguage();
