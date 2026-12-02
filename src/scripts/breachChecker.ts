/**
 * Breach checker UI. The check runs ONLY when the user presses the button
 * (or Enter in the field), never while typing. See lib/breach/hibp.ts for the
 * k-anonymity protocol.
 */
import { BreachCheckError, checkPasswordBreach, sha1Hex } from '../lib/breach/hibp';
import { bindPasswordField } from './passwordField';

const root = document.querySelector<HTMLElement>('[data-breach-checker]');

if (root) {
  const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const button = $<HTMLButtonElement>('[data-check]');
  const status = $('[data-status]');
  const result = $('[data-result]');
  const found = $('[data-found]');
  const notFound = $('[data-not-found]');
  const error = $('[data-error]');
  const errorText = $('[data-error-text]');
  const count = $('[data-count]');
  const transparency = $('[data-transparency]');
  const prefixEl = $('[data-prefix]');

  let busy = false;
  let requestId = 0;

  const resetResult = () => {
    result.hidden = true;
    found.hidden = true;
    notFound.hidden = true;
    error.hidden = true;
    transparency.hidden = true;
    count.textContent = '';
    prefixEl.textContent = '';
  };

  const { input } = bindPasswordField($('[data-pw-root]'), (value) => {
    // A result for a different value would be misleading; clear it on every edit.
    requestId += 1;
    resetResult();
    button.disabled = busy || value.length === 0;
  });

  const run = async () => {
    const password = input.value;
    if (!password || busy) return;
    busy = true;
    const myId = ++requestId;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    status.textContent = 'Checking…';
    resetResult();

    try {
      const outcome = await checkPasswordBreach(password);
      const prefix = (await sha1Hex(password)).slice(0, 5);
      if (myId !== requestId) return; // input changed meanwhile
      result.hidden = false;
      transparency.hidden = false;
      prefixEl.textContent = prefix;
      if (outcome.found) {
        found.hidden = false;
        count.textContent = `${outcome.count.toLocaleString('en-US')} time${outcome.count === 1 ? '' : 's'}`;
        status.textContent = `Warning: this password has appeared in breaches ${outcome.count.toLocaleString('en-US')} times.`;
      } else {
        notFound.hidden = false;
        status.textContent = 'Not found in known breaches. That doesn’t guarantee it’s safe.';
      }
    } catch (err) {
      if (myId !== requestId) return;
      result.hidden = false;
      error.hidden = false;
      errorText.textContent =
        err instanceof BreachCheckError ? err.message : 'Something went wrong. Please try again.';
      status.textContent = errorText.textContent;
    } finally {
      busy = false;
      button.removeAttribute('aria-busy');
      button.disabled = input.value.length === 0;
      if (myId === requestId && !result.hidden) result.focus({ preventScroll: false });
    }
  };

  button.addEventListener('click', run);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      void run();
    }
  });
}
