/**
 * Lazily loads and configures the zxcvbn-ts pattern-aware estimator.
 *
 * The dictionaries are a few hundred kilobytes, so they're loaded on demand
 * in their own chunk after the page renders. Everything is bundled locally:
 * no network request is made to any third party. zxcvbn-ts's optional
 * "haveibeenpwned" matcher is NOT enabled: it would send network requests
 * while the user types. Breach checks happen only on explicit request
 * (see lib/breach/hibp.ts).
 */
import type { ZxcvbnResult } from '@zxcvbn-ts/core';

export type Estimator = (password: string, userInputs?: string[]) => ZxcvbnResult;

let loading: Promise<Estimator> | null = null;

export function loadEstimator(): Promise<Estimator> {
  loading ??= (async () => {
    const [core, common, en] = await Promise.all([
      import('@zxcvbn-ts/core'),
      import('@zxcvbn-ts/language-common'),
      import('@zxcvbn-ts/language-en'),
    ]);
    core.zxcvbnOptions.setOptions({
      translations: en.translations,
      graphs: common.adjacencyGraphs,
      dictionary: { ...common.dictionary, ...en.dictionary },
      useLevenshteinDistance: true,
    });
    const estimator: Estimator = (password, userInputs = []) => core.zxcvbn(password, userInputs);
    return estimator;
  })();
  loading.catch(() => {
    loading = null; // allow a retry after a failed chunk load
  });
  return loading;
}
