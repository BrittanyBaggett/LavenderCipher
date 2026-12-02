/**
 * Assembles the contact email link in the browser so the plain address isn't
 * in the HTML for simple scrapers. Falls back to the "[at] [dot]" text
 * without JavaScript.
 */
const el = document.querySelector<HTMLElement>('[data-email]');
if (el?.dataset.user && el.dataset.domain) {
  const address = `${el.dataset.user}@${el.dataset.domain}`;
  const link = document.createElement('a');
  link.href = `mailto:${address}`;
  link.textContent = address;
  el.replaceChildren(link);
  const hint = el.nextElementSibling;
  if (hint?.classList.contains('hint')) hint.remove();
}
