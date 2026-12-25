function setupLanguageMenu(onLanguageChange) {
  const languageMenu = document.querySelector('#language-menu');
  const languageToggle = document.querySelector('#language-toggle');
  const languageOptions = document.querySelector('#language-options');

  languageToggle.addEventListener('click', () => {
    const isOpen = languageMenu.classList.toggle('open');
    languageToggle.setAttribute('aria-expanded', String(isOpen));
  });

  languageOptions.addEventListener('click', (event) => {
    const button = event.target.closest('[data-lang]');
    if (!button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    languageMenu.classList.remove('open');
    languageToggle.setAttribute('aria-expanded', 'false');
    onLanguageChange(button.dataset.lang);
  });

  document.addEventListener('click', (event) => {
    if (languageMenu.contains(event.target)) return;
    languageMenu.classList.remove('open');
    languageToggle.setAttribute('aria-expanded', 'false');
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    languageMenu.classList.remove('open');
    languageToggle.setAttribute('aria-expanded', 'false');
  });
}
