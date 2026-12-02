/** Estimated reading time in minutes for Markdown text (≈ 225 words/minute). */
export function readingTime(markdown: string): number {
  const words = markdown
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_`[\]()-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 225));
}
