/**
 * Wires every [data-checker] on the page. Everything happens locally: the
 * password goes from the input to zxcvbn-ts and the analysis module, and only
 * the results are rendered. Nothing is sent, stored or logged.
 */
import { loadEstimator, type Estimator } from '../lib/strength/estimator';
import { analyzePassword } from '../lib/strength/analyze';
import { debounce } from '../lib/ui/dom';
import {
  formatGuesses,
  renderCrackTable,
  renderIssues,
  renderList,
  renderMeter,
} from '../lib/ui/strengthView';
import { bindPasswordField } from './passwordField';

function initChecker(root: HTMLElement) {
  const compact = root.dataset.variant === 'compact';
  const fieldRoot = root.querySelector<HTMLElement>('[data-pw-root]')!;
  const meter = root.querySelector<HTMLElement>('[data-meter]')!;
  const results = root.querySelector<HTMLElement>('[data-results]')!;
  const loading = root.querySelector<HTMLElement>('[data-loading]')!;
  const live = root.querySelector<HTMLElement>('[data-live]')!;
  const issues = root.querySelector<HTMLElement>('[data-issues]')!;

  let estimator: Estimator | null = null;
  let pending = '';
  let lastAnnounced = '';

  const announceRating = debounce((label: string) => {
    if (label !== lastAnnounced) {
      live.textContent = `Strength: ${label}`;
      lastAnnounced = label;
    }
  }, 700);

  const render = (value: string) => {
    if (!value) {
      results.hidden = true;
      renderMeter(meter, null);
      lastAnnounced = '';
      live.textContent = '';
      return;
    }
    if (!estimator) {
      pending = value;
      loading.hidden = false;
      return;
    }
    const analysis = analyzePassword(value, estimator(value));
    results.hidden = false;
    renderMeter(meter, analysis.rating);
    announceRating(analysis.rating.label);

    if (compact) {
      const fast = analysis.scenarios.find((s) => s.id === 'offline-fast')!;
      const throttled = analysis.scenarios.find((s) => s.id === 'online-throttled')!;
      root.querySelector('[data-compact-summary]')!.textContent =
        `Offline attack on a fast hash: ${fast.display.toLowerCase()} · Rate-limited online guessing: ${throttled.display.toLowerCase()}`;
      renderIssues(issues, { ...analysis, issues: analysis.issues.slice(0, 2) });
      return;
    }

    const types = Object.values(analysis.characterTypes).filter(Boolean).length;
    root.querySelector('[data-stat-length]')!.textContent = String(analysis.length);
    root.querySelector('[data-stat-guesses]')!.textContent = formatGuesses(analysis.guessesLog10);
    root.querySelector('[data-stat-types]')!.textContent = `${types} of 4`;
    const capped = root.querySelector<HTMLElement>('[data-capped]')!;
    capped.hidden = !analysis.cappedReason;
    capped.textContent = analysis.cappedReason ?? '';

    renderIssues(issues, analysis);
    renderList(root.querySelector('[data-positives]')!, analysis.positives);
    renderList(root.querySelector('[data-suggestions]')!, analysis.suggestions);
    renderCrackTable(root.querySelector('[data-crack-body]')!, analysis);
  };

  // Analysis is fast, but a short debounce keeps typing smooth on slow devices.
  // Always read the live value so a late render can't show a cleared password.
  const input = fieldRoot.querySelector<HTMLInputElement>('[data-pw-input]')!;
  const scheduleRender = debounce(() => render(input.value), 60);
  bindPasswordField(fieldRoot, (value) => (value ? scheduleRender() : render('')));

  // Load the estimator in the background, after first paint.
  const load = () =>
    loadEstimator()
      .then((est) => {
        estimator = est;
        loading.hidden = true;
        if (pending) render(input.value);
        pending = '';
      })
      .catch(() => {
        loading.hidden = false;
        loading.textContent = 'The strength analyzer couldn’t load. Please reload the page.';
      });
  if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 1500 });
  else setTimeout(load, 200);
}

document.querySelectorAll<HTMLElement>('[data-checker]').forEach(initChecker);
