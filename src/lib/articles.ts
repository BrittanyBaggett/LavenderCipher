/**
 * Learning Center articles, with scheduled publishing.
 *
 * An article whose `published` date is in the future is left out of the build
 * (pages, lists, sitemap) until a build runs on or after that date. The
 * GitHub Actions workflow .github/workflows/scheduled-publish.yml rebuilds the
 * site daily so scheduled articles appear on their dates. The dev server shows
 * every article so drafts can be previewed.
 */
import { getCollection, type CollectionEntry } from 'astro:content';

export type Article = CollectionEntry<'learn'>;

export function isPublished(article: Article, now: Date = new Date()): boolean {
  return article.data.published.getTime() <= now.getTime();
}

export async function getPublishedArticles(): Promise<Article[]> {
  const now = new Date();
  return getCollection('learn', (a) => import.meta.env.DEV || isPublished(a, now));
}
