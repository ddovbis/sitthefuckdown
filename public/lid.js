const root = new URL('./', document.currentScript.src);
const slug = 'but-close-the-lid-when-flushing/';
function articlePath(lang) {
  return new URL(lang === 'en' ? slug : lang + '/' + slug, root).pathname;
}

const lang = document.documentElement.lang;
const requested = new URLSearchParams(location.search).get('lang');
if (lang === 'en' && ['ro', 'ru', 'hu'].includes(requested)) {
  location.replace(articlePath(requested));
}

document.querySelector(`[data-lang="${lang}"]`).classList.add('active');
setupLanguageMenu(next => {
  try { localStorage.setItem('stfd-language', next); } catch {}
  if (next !== lang) location.assign(articlePath(next));
});

const pledge = document.querySelector('#pledge');
const hint = document.querySelector('#microcopy');
pledge.addEventListener('click', () => {
  pledge.textContent = pledge.dataset.done;
  hint.textContent = hint.dataset.thanks;
  pledge.disabled = true;
});
