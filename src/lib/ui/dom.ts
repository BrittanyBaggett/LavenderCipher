/**
 * Tiny DOM helpers. All text goes through textContent, never innerHTML, so
 * nothing a user types can ever be interpreted as markup. This is also what
 * makes the strict Trusted Types policy possible.
 */
import { createIcon, type IconName } from './icons';

type Child = Node | string | null | undefined | false;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | boolean | undefined> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === false) continue;
    if (key === 'class') el.className = String(value);
    else if (key === 'text') el.textContent = String(value);
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    el.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return el;
}

export function iconButton(
  icon: IconName,
  label: string,
  attrs: Record<string, string | boolean | undefined> = {},
): HTMLButtonElement {
  const btn = h('button', { type: 'button', class: 'btn btn--ghost btn--icon btn--sm', 'aria-label': label, title: label, ...attrs });
  btn.append(createIcon(icon));
  return btn;
}

export function qs<T extends Element = HTMLElement>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`Missing element: ${selector}`);
  return el;
}

export function clear(el: Element): void {
  el.replaceChildren();
}

/** Calls `fn` at most once per animation frame / `wait` ms, with the latest args. */
export function debounce<A extends unknown[]>(fn: (...args: A) => void, wait = 80): (...args: A) => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (...args: A) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

/** Polite live-region announcement for screen readers. */
export function announce(region: HTMLElement, message: string): void {
  region.textContent = '';
  // A separate task ensures repeated identical messages are announced.
  setTimeout(() => {
    region.textContent = message;
  }, 30);
}
