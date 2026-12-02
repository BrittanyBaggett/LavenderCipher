/**
 * Copy-to-clipboard with visible and screen-reader feedback.
 * The value is written to the system clipboard only. It's never logged or
 * stored anywhere else.
 */
import { createIcon } from './icons';

const RESET_MS = 1800;

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }
  // Legacy fallback for browsers without the async Clipboard API.
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.className = 'visually-hidden';
  document.body.append(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  ta.value = '';
  ta.remove();
  return ok;
}

/**
 * Wires a button to copy the value returned by `getValue`. The button shows a
 * check mark briefly, and `status` (a live region) announces the result.
 */
export function bindCopyButton(button: HTMLButtonElement, getValue: () => string, status?: HTMLElement): void {
  const originalLabel = button.getAttribute('aria-label') ?? 'Copy';
  button.addEventListener('click', async () => {
    const value = getValue();
    if (!value) return;
    const ok = await copyText(value);
    const icon = button.querySelector('svg');
    const textNode = button.querySelector('[data-copy-text]');
    if (ok) {
      button.dataset.copied = 'true';
      button.setAttribute('aria-label', 'Copied');
      if (icon) icon.replaceWith(createIcon('check'));
      if (textNode) textNode.textContent = 'Copied';
      if (status) {
        status.textContent = '';
        setTimeout(() => (status.textContent = 'Copied to clipboard.'), 30);
      }
      setTimeout(() => {
        delete button.dataset.copied;
        button.setAttribute('aria-label', originalLabel);
        const current = button.querySelector('svg');
        if (current) current.replaceWith(createIcon('copy'));
        if (textNode) textNode.textContent = 'Copy';
      }, RESET_MS);
    } else if (status) {
      status.textContent = 'Copy failed. Select the text and copy it manually.';
    }
  });
}
