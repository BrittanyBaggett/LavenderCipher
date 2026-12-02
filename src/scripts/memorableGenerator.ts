/** Memorable password generator UI. Generation: lib/generators/memorable.ts (Web Crypto). */
import {
  generateMemorablePasswords,
  sanitizeInspiration,
  type MemorableSuggestion,
} from '../lib/generators/memorable';
import { formatBits } from '../lib/entropy';
import { loadEstimator, type Estimator } from '../lib/strength/estimator';
import { analyzePassword } from '../lib/strength/analyze';
import { bindCopyButton } from '../lib/ui/clipboard';
import { clear, h, iconButton } from '../lib/ui/dom';
import { strengthChip } from '../lib/ui/strengthView';
import { onWipe } from './passwordField';

const root = document.querySelector<HTMLElement>('[data-memorable-generator]');

/** Minimum pattern-aware rating level a suggestion must reach (3 = Strong). */
const MIN_LEVEL = 3;

if (root) {
  const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const input = $<HTMLInputElement>('[data-inspiration]');
  const list = $<HTMLOListElement>('[data-list]');
  const status = $('[data-status]');
  const loading = $('[data-loading]');
  const errorEl = $('[data-error]');

  let estimator: Estimator | null = null;
  let suggestions: MemorableSuggestion[] = [];

  const inspiration = () => sanitizeInspiration(input.value);
  const userInputs = () => (inspiration() ? [inspiration()] : []);

  /** Pattern-aware check: the inspiration word is passed as known user input. */
  const accept = (pw: string) =>
    !estimator || analyzePassword(pw, estimator(pw, userInputs())).rating.level >= MIN_LEVEL;

  const item = (s: MemorableSuggestion, index: number): HTMLLIElement => {
    const copyBtn = iconButton('copy', `Copy suggestion ${index + 1}`);
    bindCopyButton(copyBtn, () => s.password, status);
    const regenBtn = iconButton('refresh', `Replace suggestion ${index + 1}`);
    regenBtn.addEventListener('click', () => {
      const existing = new Set(suggestions.map((x) => x.password));
      const [replacement] = generateMemorablePasswords({
        inspiration: input.value,
        count: 1,
        accept: (pw) => !existing.has(pw) && accept(pw),
      });
      if (!replacement) return;
      suggestions[index] = replacement;
      const next = item(replacement, index);
      li.replaceWith(next);
      next.querySelector<HTMLButtonElement>('button')?.focus();
      status.textContent = `Suggestion ${index + 1} replaced.`;
    });

    const meta = h('span', { class: 'pw-item__meta' });
    if (estimator) meta.append(strengthChip(analyzePassword(s.password, estimator(s.password, userInputs())).rating));
    meta.append(h('span', { text: `≈ ${formatBits(s.entropyBits)} from random parts` }));
    if (s.usesInspiration) meta.append(h('span', { text: '· includes your word' }));

    const li = h(
      'li',
      { class: 'pw-item' },
      h('span', { class: 'pw-item__value', text: s.password }),
      h('span', { class: 'pw-item__actions' }, copyBtn, regenBtn),
      meta,
    );
    return li;
  };

  const generate = () => {
    errorEl.textContent = '';
    if (input.value.trim() && !inspiration()) {
      errorEl.textContent = 'Your inspiration had no letters or numbers, so it was ignored.';
    }
    suggestions = generateMemorablePasswords({ inspiration: input.value, accept });
    clear(list);
    suggestions.forEach((s, i) => list.append(item(s, i)));
    loading.hidden = true;
    status.textContent = `${suggestions.length} new suggestions generated.`;
  };

  $('[data-generate]').addEventListener('click', generate);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      generate();
    }
  });

  onWipe(() => {
    input.value = '';
    suggestions = [];
    clear(list);
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) generate();
  });
  if (input.value) input.value = '';

  // Wait briefly for the estimator so the first batch is quality-checked.
  loadEstimator()
    .then((est) => {
      estimator = est;
    })
    .catch(() => {
      errorEl.textContent = 'The strength analyzer couldn’t load, so suggestions are shown without a strength rating.';
    })
    .finally(generate);
}
