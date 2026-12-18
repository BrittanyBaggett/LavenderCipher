/** Random password generator UI. Generation: lib/generators/random.ts (Web Crypto). */
import {
  DEFAULT_RANDOM_OPTIONS,
  GeneratorOptionsError,
  clampLength,
  generateRandomPasswords,
  poolSizeFor,
  randomPasswordEntropy,
  type RandomPasswordOptions,
} from '../lib/generators/random';
import { describeEntropy, formatBits } from '../lib/entropy';
import { loadEstimator, type Estimator } from '../lib/strength/estimator';
import { analyzePassword } from '../lib/strength/analyze';
import { bindCopyButton } from '../lib/ui/clipboard';
import { clear, h, iconButton } from '../lib/ui/dom';
import { generatedRating, strengthChip } from '../lib/ui/strengthView';
import { onWipe } from './passwordField';

const root = document.querySelector<HTMLElement>('[data-random-generator]');

if (root) {
  const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const valueEl = $('[data-value]');
  const list = $<HTMLUListElement>('[data-list]');
  const entropyEl = $('[data-entropy]');
  const poolEl = $('[data-pool]');
  const errorEl = $('[data-error]');
  const status = $('[data-status]');
  const range = $<HTMLInputElement>('[data-length-range]');
  const number = $<HTMLInputElement>('[data-length-number]');
  const exclude = $<HTMLInputElement>('[data-exclude]');
  const count = $<HTMLSelectElement>('[data-count]');
  const requireEach = $<HTMLInputElement>('[data-require]');
  const ambiguous = $<HTMLInputElement>('[data-ambiguous]');
  const classInputs = Array.from(root.querySelectorAll<HTMLInputElement>('[data-class]'));

  let current: string[] = [];
  let currentBits = 0;
  let estimator: Estimator | null = null;

  const readOptions = (): RandomPasswordOptions => {
    const checked = (name: string) => classInputs.find((i) => i.name === name)?.checked ?? false;
    return {
      ...DEFAULT_RANDOM_OPTIONS,
      length: clampLength(Number(range.value)),
      upper: checked('upper'),
      lower: checked('lower'),
      digits: checked('digits'),
      symbols: checked('symbols'),
      excludeAmbiguous: ambiguous.checked,
      exclude: exclude.value,
      requireEachClass: requireEach.checked,
    };
  };

  const strengthFor = (pw: string): HTMLElement => {
    const chip = estimator
      ? strengthChip(generatedRating(analyzePassword(pw, estimator(pw)).rating, currentBits))
      : h('span', { class: 'chip chip--neutral', text: 'Analyzing…' });
    chip.setAttribute('data-strength', '');
    return chip;
  };

  /** Paints `current` without generating anything new. */
  const paint = () => {
    const [first, ...rest] = current;
    valueEl.textContent = first ?? '—';
    root.querySelector('[data-single] [data-strength]')?.replaceWith(first ? strengthFor(first) : h('span', { 'data-strength': '' }));

    list.hidden = rest.length === 0;
    clear(list);
    rest.forEach((pw, i) => {
      const copyBtn = iconButton('copy', `Copy password ${i + 2}`);
      bindCopyButton(copyBtn, () => pw, status);
      list.append(
        h(
          'li',
          { class: 'pw-item' },
          h('span', { class: 'pw-item__value', text: pw }),
          h('span', { class: 'pw-item__actions' }, copyBtn),
          h('span', { class: 'pw-item__meta' }, strengthFor(pw)),
        ),
      );
    });
  };

  const generate = () => {
    errorEl.textContent = '';
    try {
      const opts = readOptions();
      current = generateRandomPasswords(opts, Number(count.value));
      const bits = randomPasswordEntropy(opts);
      currentBits = bits;
      entropyEl.textContent = `Entropy: ${formatBits(bits)}`;
      entropyEl.title = describeEntropy(bits);
      poolEl.textContent = `${poolSizeFor(opts)} possible characters`;
      status.textContent = current.length === 1 ? 'New password generated.' : `${current.length} new passwords generated.`;
    } catch (err) {
      current = [];
      entropyEl.textContent = '';
      poolEl.textContent = '';
      errorEl.textContent =
        err instanceof GeneratorOptionsError ? err.message : 'Something went wrong. Please try again.';
    }
    paint();
  };

  // Keep range and number inputs in sync.
  range.addEventListener('input', () => {
    number.value = range.value;
    generate();
  });
  number.addEventListener('change', () => {
    const v = clampLength(Number(number.value));
    number.value = String(v);
    range.value = String(v);
    generate();
  });

  [...classInputs, requireEach, ambiguous, count].forEach((el) => el.addEventListener('change', generate));
  exclude.addEventListener('input', generate);
  $('[data-regenerate]').addEventListener('click', generate);
  bindCopyButton($<HTMLButtonElement>('[data-copy]'), () => current[0] ?? '', status);

  onWipe(() => {
    current = [];
    valueEl.textContent = '';
    clear(list);
  });
  // Values are wiped on pagehide; make fresh ones if restored from the back/forward cache.
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) generate();
  });

  generate();
  loadEstimator()
    .then((est) => {
      estimator = est;
      paint();
    })
    .catch(() => {
      root.querySelectorAll('.chip--neutral').forEach((c) => (c.textContent = 'Strength unavailable'));
    });
}
