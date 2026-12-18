/**
 * Renders strength analysis into existing markup (see components/StrengthMeter.astro
 * and components/PasswordChecker.astro). Text only, never HTML.
 */
import { RATINGS, ratingForLog10, type Analysis, type Rating } from '../strength/analyze';
import { clear, h } from './dom';

/**
 * Rating for a GENERATED password: the lower of the pattern-aware estimate and
 * the rating implied by the generation method's exact entropy. The pattern
 * estimator can't know a password was drawn from limited word lists, so on its
 * own it can overstate strength; the entropy can't see accidental patterns.
 * Taking the lower of the two never flatters a password.
 */
export function generatedRating(patternRating: Rating, entropyBits: number): Rating {
  const fromEntropy = ratingForLog10(entropyBits * Math.log10(2));
  return RATINGS[Math.min(patternRating.level, fromEntropy.level)]!;
}

export function renderMeter(meter: HTMLElement, rating: Rating | null, summaryOverride?: string): void {
  const label = meter.querySelector<HTMLElement>('[data-meter-label]');
  const summary = meter.querySelector<HTMLElement>('[data-meter-summary]');
  if (!rating) {
    delete meter.dataset.level;
    if (label) label.textContent = meter.dataset.emptyLabel ?? 'Start typing';
    if (summary) summary.textContent = meter.dataset.emptySummary ?? '';
    meter.setAttribute('aria-valuenow', '0');
    meter.setAttribute('aria-valuetext', 'No password entered');
    return;
  }
  meter.dataset.level = String(rating.level);
  if (label) label.textContent = rating.label;
  if (summary) summary.textContent = summaryOverride ?? rating.summary;
  meter.setAttribute('aria-valuenow', String(rating.level + 1));
  meter.setAttribute('aria-valuetext', `${rating.label}. ${summaryOverride ?? rating.summary}`);
}

export function strengthChip(rating: Rating): HTMLSpanElement {
  return h('span', { class: 'chip', 'data-level': String(rating.level), text: rating.label });
}

export function renderIssues(list: HTMLElement, analysis: Analysis): void {
  clear(list);
  for (const issue of analysis.issues) {
    list.append(
      h(
        'li',
        { class: 'issue', 'data-severity': issue.severity },
        h('span', {}, h('span', { class: 'issue__title', text: issue.title }), h('span', { class: 'issue__detail', text: issue.detail })),
      ),
    );
  }
}

export function renderList(list: HTMLElement, items: string[]): void {
  clear(list);
  for (const item of items) list.append(h('li', { text: item }));
}

export function renderCrackTable(tbody: HTMLElement, analysis: Analysis): void {
  clear(tbody);
  for (const s of analysis.scenarios) {
    tbody.append(
      h(
        'tr',
        {},
        h('th', { scope: 'row' }, s.label, h('span', { class: 'crack-table__desc', text: `${s.description} (${s.rateLabel})` })),
        h('td', { class: 'crack-table__time', text: s.display }),
      ),
    );
  }
}

export function formatGuesses(log10: number): string {
  if (log10 < 6) return Math.round(10 ** log10).toLocaleString('en-US');
  return `10^${log10.toFixed(1)}`;
}
