/** Passphrase generator UI. Generation: lib/generators/passphrase.ts (Web Crypto + EFF list). */
import {
  DEFAULT_PASSPHRASE_OPTIONS,
  clampWords,
  generatePassphrase,
  passphraseEntropy,
  type Capitalization,
  type PassphraseOptions,
} from '../lib/generators/passphrase';
import { describeEntropy, formatBits } from '../lib/entropy';
import { loadEstimator, type Estimator } from '../lib/strength/estimator';
import { analyzePassword } from '../lib/strength/analyze';
import { bindCopyButton } from '../lib/ui/clipboard';
import { h } from '../lib/ui/dom';
import { generatedRating, strengthChip } from '../lib/ui/strengthView';
import { onWipe } from './passwordField';

const root = document.querySelector<HTMLElement>('[data-passphrase-generator]');

if (root) {
  const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const valueEl = $('[data-value]');
  const entropyEl = $('[data-entropy]');
  const entropyDesc = $('[data-entropy-desc]');
  const lengthEl = $('[data-length]');
  const status = $('[data-status]');
  const range = $<HTMLInputElement>('[data-words-range]');
  const number = $<HTMLInputElement>('[data-words-number]');
  const customWrap = $('[data-custom-wrap]');
  const custom = $<HTMLInputElement>('[data-custom]');
  const numberOpt = $<HTMLInputElement>('[data-number]');
  const symbolOpt = $<HTMLInputElement>('[data-symbol]');
  const sepInputs = Array.from(root.querySelectorAll<HTMLInputElement>('[data-sep]'));
  const capInputs = Array.from(root.querySelectorAll<HTMLInputElement>('[data-cap]'));

  let current = '';
  let currentBits = 0;
  let estimator: Estimator | null = null;

  const readOptions = (): PassphraseOptions => {
    const sep = sepInputs.find((i) => i.checked)?.value ?? '-';
    customWrap.hidden = sep !== 'custom';
    return {
      ...DEFAULT_PASSPHRASE_OPTIONS,
      words: clampWords(Number(range.value)),
      separator: sep === 'custom' ? custom.value : sep,
      capitalization: (capInputs.find((i) => i.checked)?.value ?? 'lower') as Capitalization,
      includeNumber: numberOpt.checked,
      includeSymbol: symbolOpt.checked,
    };
  };

  const paintStrength = () => {
    const old = root.querySelector('[data-strength]');
    if (!old || !current) return;
    const chip = estimator
      ? strengthChip(generatedRating(analyzePassword(current, estimator(current)).rating, currentBits))
      : h('span', { class: 'chip chip--neutral', text: 'Analyzing…' });
    chip.setAttribute('data-strength', '');
    old.replaceWith(chip);
  };

  const generate = () => {
    const opts = readOptions();
    current = generatePassphrase(opts);
    valueEl.textContent = current;
    const bits = passphraseEntropy(opts);
    currentBits = bits;
    entropyEl.textContent = `Entropy: ${formatBits(bits)}`;
    entropyDesc.textContent = `${describeEntropy(bits)}. Calculated from how it was generated (${opts.words} random words from 7,776${
      opts.includeNumber || opts.includeSymbol || opts.capitalization === 'one-upper' ? ', plus random extras' : ''
    }).`;
    lengthEl.textContent = `${Array.from(current).length} characters`;
    paintStrength();
    status.textContent = 'New passphrase generated.';
  };

  range.addEventListener('input', () => {
    number.value = range.value;
    generate();
  });
  number.addEventListener('change', () => {
    const v = clampWords(Number(number.value));
    number.value = String(v);
    range.value = String(v);
    generate();
  });
  [...sepInputs, ...capInputs, numberOpt, symbolOpt].forEach((el) => el.addEventListener('change', generate));
  custom.addEventListener('input', generate);
  $('[data-regenerate]').addEventListener('click', generate);
  bindCopyButton($<HTMLButtonElement>('[data-copy]'), () => current, status);

  onWipe(() => {
    current = '';
    valueEl.textContent = '';
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) generate();
  });

  generate();
  loadEstimator()
    .then((est) => {
      estimator = est;
      paintStrength();
    })
    .catch(() => {
      const chip = root.querySelector('[data-strength]');
      if (chip) chip.textContent = 'Strength unavailable';
    });
}
