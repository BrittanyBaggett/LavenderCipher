/**
 * Behavior for components/PasswordField.astro: show/hide, clear, and wiping
 * the value when the page is hidden or unloaded. Wiping keeps it out of the
 * back/forward cache and form restoration.
 */
import { createIcon } from '../lib/ui/icons';

export interface PasswordFieldHandle {
  input: HTMLInputElement;
  clear: () => void;
}

const wipers = new Set<() => void>();
let lifecycleBound = false;

function bindLifecycle() {
  if (lifecycleBound) return;
  lifecycleBound = true;
  // pagehide fires on navigation, tab close and bfcache entry.
  window.addEventListener('pagehide', () => wipers.forEach((wipe) => wipe()));
}

/** Registers a callback that wipes sensitive UI state when the page is hidden. */
export function onWipe(fn: () => void): void {
  bindLifecycle();
  wipers.add(fn);
}

export function bindPasswordField(root: HTMLElement, onChange: (value: string) => void): PasswordFieldHandle {
  const input = root.querySelector<HTMLInputElement>('[data-pw-input]')!;
  const toggle = root.querySelector<HTMLButtonElement>('[data-pw-toggle]')!;
  const clearBtn = root.querySelector<HTMLButtonElement>('[data-pw-clear]')!;

  const setVisible = (visible: boolean) => {
    input.type = visible ? 'text' : 'password';
    const label = visible ? 'Hide password' : 'Show password';
    toggle.setAttribute('aria-pressed', String(visible));
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
    toggle.querySelector('svg')?.replaceWith(createIcon(visible ? 'eye-off' : 'eye'));
  };

  const updateClearState = () => {
    clearBtn.disabled = input.value.length === 0;
  };

  toggle.addEventListener('click', () => setVisible(input.type === 'password'));

  const clear = () => {
    input.value = '';
    updateClearState();
    onChange('');
  };

  clearBtn.addEventListener('click', () => {
    clear();
    input.focus();
  });

  input.addEventListener('input', () => {
    updateClearState();
    onChange(input.value);
  });

  onWipe(() => {
    clear();
    setVisible(false);
  });

  // Some browsers restore field values on reload; never keep them.
  if (input.value) clear();
  updateClearState();

  return { input, clear };
}
