import fs from 'node:fs';
import path from 'node:path';
import { splitWidgetBlocks, WidgetBlockError, widgetIds } from './blocks';
import { framesToMarkdown } from './frames';
import { parseWidgetSpec, type WidgetSpec } from './spec';

export class StaleFallbackError extends Error {
  constructor(page: string, id: string) {
    super(
      `${page}: the walkthrough inside <!-- widget: ${id} --> does not match widgets/${id}.json. Run \`pnpm widgets sync\` and commit the page.`,
    );
    this.name = 'StaleFallbackError';
  }
}

/** Where a page's widget specs live: `<docsDir>/widgets/<id>.json`. */
export function widgetSpecPath(docsDir: string, id: string): string {
  return path.join(docsDir, 'widgets', `${id}.json`);
}

function readJson(file: string): unknown {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(
      `${file}: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
}

export function readWidgetSpec(docsDir: string, id: string): WidgetSpec {
  const file = widgetSpecPath(docsDir, id);
  if (!fs.existsSync(file)) {
    throw new Error(`${file}: no spec for widget ${JSON.stringify(id)}`);
  }
  return parseWidgetSpec(readJson(file), file, id);
}

/**
 * Every widget a page uses, validated, with the page's walkthrough checked
 * against the one the spec generates. Throws on the first problem, so ingest
 * and the build fail rather than publishing a widget that drifted.
 */
export function loadPageWidgets(
  markdown: string,
  page: string,
  docsDir: string,
): Record<string, WidgetSpec> {
  const segments = splitWidgetBlocks(markdown, page);
  const ids = widgetIds(segments);
  const repeated = ids.find((id, i) => ids.indexOf(id) !== i);
  if (repeated !== undefined) {
    // Both players would share one URL parameter and one DOM id.
    throw new WidgetBlockError(
      page,
      `widget ${JSON.stringify(repeated)} is used twice; use each widget once per page`,
    );
  }
  return Object.fromEntries(
    segments.flatMap((segment) => {
      if (segment.kind !== 'widget') {
        return [];
      }
      const spec = readWidgetSpec(docsDir, segment.id);
      if (segment.fallback !== framesToMarkdown(spec)) {
        throw new StaleFallbackError(page, segment.id);
      }
      return [[segment.id, spec] as const];
    }),
  );
}
