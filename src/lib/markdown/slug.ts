/** Heading text → anchor id. Shared by the ingest (TOC) and the renderer (ids). */
export function slugify(text: string): string {
  return text
    .replace(/[#*_`[\]]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-');
}
