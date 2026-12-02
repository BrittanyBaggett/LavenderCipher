/**
 * Closes header dropdowns (<details data-dropdown>) on outside click, on
 * Escape, and when another dropdown opens. Works without JS too: <details>
 * opens and closes natively.
 */
const dropdowns = Array.from(document.querySelectorAll<HTMLDetailsElement>('details[data-dropdown]'));

document.addEventListener('click', (event) => {
  for (const d of dropdowns) {
    if (d.open && !d.contains(event.target as Node)) d.open = false;
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  for (const d of dropdowns) {
    if (d.open) {
      d.open = false;
      d.querySelector('summary')?.focus();
    }
  }
});

for (const d of dropdowns) {
  d.addEventListener('toggle', () => {
    if (!d.open) return;
    for (const other of dropdowns) if (other !== d) other.open = false;
  });
}
