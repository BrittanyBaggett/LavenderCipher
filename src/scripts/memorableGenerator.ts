/**
 * Memorable password generator UI, with two styles:
 *  - "words":     lib/generators/memorable.ts (random words, up to 30 characters)
 *  - "sentences": lib/generators/sentence.ts (themed silly sentences, short and long)
 * All randomness comes from the Web Crypto API; nothing leaves the page.
 */
import { generateMemorablePasswords, sanitizeInspiration } from '../lib/generators/memorable';
import {
  SENTENCE_MAX_LENGTH,
  generateSentencePasswords,
  type SentenceKind,
} from '../lib/generators/sentence';
import type { ThemeId } from '../data/phrases';
import { formatBits } from '../lib/entropy';
import { loadEstimator, type Estimator } from '../lib/strength/estimator';
import { analyzePassword, type Rating } from '../lib/strength/analyze';
import { bindCopyButton } from '../lib/ui/clipboard';
import { clear, h, iconButton } from '../lib/ui/dom';
import { generatedRating, strengthChip } from '../lib/ui/strengthView';
import { onWipe } from './passwordField';

type Style = 'words' | 'sentences';

interface Suggestion {
  password: string;
  entropyBits: number;
  style: Style;
  kind?: SentenceKind;
  usesInspiration?: boolean;
}

/** Minimum rating a suggestion must reach before it is shown (3 = Strong, 2 = Moderate). */
const MIN_LEVEL: Record<'words' | SentenceKind, number> = { words: 3, long: 3, short: 2 };

const root = document.querySelector<HTMLElement>('[data-memorable-generator]');

if (root) {
  const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const input = $<HTMLInputElement>('[data-inspiration]');
  const inspirationWrap = $('[data-inspiration-wrap]');
  const themeWrap = $('[data-theme-wrap]');
  const list = $<HTMLOListElement>('[data-list]');
  const status = $('[data-status]');
  const loading = $('[data-loading]');
  const errorEl = $('[data-error]');
  const styleInputs = Array.from(root.querySelectorAll<HTMLInputElement>('[data-style]'));
  const themeInputs = Array.from(root.querySelectorAll<HTMLInputElement>('[data-theme]'));
  const styleHints = Array.from(root.querySelectorAll<HTMLElement>('[data-style-hint]'));

  let estimator: Estimator | null = null;
  let suggestions: Suggestion[] = [];

  const style = (): Style => (styleInputs.find((i) => i.checked)?.value as Style) ?? 'words';
  const theme = (): ThemeId => (themeInputs.find((i) => i.checked)?.value as ThemeId) ?? 'floral';
  const inspiration = () => (style() === 'words' ? sanitizeInspiration(input.value) : '');
  const userInputs = () => (inspiration() ? [inspiration()] : []);

  /** Honest rating: lower of the pattern-aware estimate and the exact generation entropy. */
  const ratingFor = (password: string, bits: number): Rating | null =>
    estimator ? generatedRating(analyzePassword(password, estimator(password, userInputs())).rating, bits) : null;

  const passes = (password: string, bits: number, gate: 'words' | SentenceKind) => {
    const rating = ratingFor(password, bits);
    return !rating || rating.level >= MIN_LEVEL[gate];
  };

  const makeWords = (count: number, exclude: Set<string>): Suggestion[] =>
    generateMemorablePasswords({
      inspiration: input.value,
      count,
      // Entropy is the same for every candidate of a given structure; check the pattern side here.
      accept: (pw) => !exclude.has(pw) && passes(pw, Infinity, 'words'),
    }).map((s) => ({ password: s.password, entropyBits: s.entropyBits, style: 'words', usesInspiration: s.usesInspiration }));

  const makeSentences = (kinds: readonly SentenceKind[] | undefined, exclude: Set<string>): Suggestion[] =>
    generateSentencePasswords({
      theme: theme(),
      kinds,
      exclude,
      accept: (pw, kind) => passes(pw, Infinity, kind),
    }).map((s) => ({ password: s.password, entropyBits: s.entropyBits, style: 'sentences', kind: s.kind }));

  const item = (s: Suggestion, index: number): HTMLLIElement => {
    const copyBtn = iconButton('copy', `Copy suggestion ${index + 1}`);
    bindCopyButton(copyBtn, () => s.password, status);
    const regenBtn = iconButton('refresh', `Replace suggestion ${index + 1}`);
    regenBtn.addEventListener('click', () => {
      const existing = new Set(suggestions.map((x) => x.password));
      const [replacement] = s.style === 'words' ? makeWords(1, existing) : makeSentences([s.kind ?? 'long'], existing);
      if (!replacement) return;
      suggestions[index] = replacement;
      const next = item(replacement, index);
      li.replaceWith(next);
      next.querySelector<HTMLButtonElement>('button')?.focus();
      status.textContent = `Suggestion ${index + 1} replaced.`;
    });

    const meta = h('span', { class: 'pw-item__meta' });
    const rating = ratingFor(s.password, s.entropyBits);
    if (rating) meta.append(strengthChip(rating));
    if (s.kind) {
      meta.append(
        h('span', {
          text: s.kind === 'long' ? 'Long sentence' : `Short sentence · fits ${SENTENCE_MAX_LENGTH.short}-character limits`,
        }),
      );
    }
    meta.append(h('span', { text: `${s.password.length} characters` }));
    meta.append(h('span', { text: `≈ ${formatBits(s.entropyBits)}${s.style === 'words' ? ' from random parts' : ''}` }));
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

  const syncControls = () => {
    const current = style();
    inspirationWrap.hidden = current !== 'words';
    themeWrap.hidden = current !== 'sentences';
    for (const hint of styleHints) hint.hidden = hint.dataset.styleHint !== current;
  };

  const generate = () => {
    errorEl.textContent = '';
    syncControls();
    if (style() === 'words' && input.value.trim() && !inspiration()) {
      errorEl.textContent = 'Your inspiration had no letters or numbers, so it was ignored.';
    }
    suggestions = style() === 'words' ? makeWords(5, new Set()) : makeSentences(undefined, new Set());
    clear(list);
    suggestions.forEach((s, i) => list.append(item(s, i)));
    loading.hidden = true;
    status.textContent = `${suggestions.length} new suggestions generated.`;
  };

  $('[data-generate]').addEventListener('click', generate);
  [...styleInputs, ...themeInputs].forEach((el) => el.addEventListener('change', generate));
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
  syncControls();

  // Wait for the estimator so the first batch is quality-checked.
  loadEstimator()
    .then((est) => {
      estimator = est;
    })
    .catch(() => {
      errorEl.textContent = 'The strength analyzer couldn’t load, so suggestions are shown without a strength rating.';
    })
    .finally(generate);
}
