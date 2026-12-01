/**
 * pnpm widgets sync [--project <id>]   rewrite every widget block's walkthrough from its spec
 * pnpm widgets steps <id> [--project <id>]   print a widget's steps as the walkthrough
 *
 * Specs live at <docsDir>/widgets/<id>.json beside the Markdown that uses them.
 * Ingest refuses a page whose walkthrough differs from its spec, and `sync` is
 * the fix it names. Only projects whose source is checked out locally are touched.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROJECTS } from '../src/config/projects.js';
import { rewriteFallbacks } from '../src/lib/widgets/blocks.js';
import { framesToMarkdown } from '../src/lib/widgets/frames.js';
import { readWidgetSpec, widgetSpecPath } from '../src/lib/widgets/load.js';

const ROOT_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

function docsDirs(projectId: string | undefined): string[] {
  const projects = PROJECTS.filter((p) => !projectId || p.id === projectId);
  if (projectId && projects.length === 0) {
    throw new Error(
      `unknown project ${JSON.stringify(projectId)}; expected one of ${PROJECTS.map((p) => p.id).join(', ')}`,
    );
  }
  return projects
    .map((p) => path.resolve(ROOT_DIR, p.localPath, p.docsDir))
    .filter((dir) => fs.existsSync(dir));
}

function sync(dirs: string[]): void {
  const changed = dirs.flatMap((dir) =>
    fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.md'))
      .map((f) => path.join(dir, f))
      .filter((file) => {
        const before = fs.readFileSync(file, 'utf8');
        const after = rewriteFallbacks(before, file, (id) =>
          framesToMarkdown(readWidgetSpec(dir, id)),
        );
        if (after !== before) {
          fs.writeFileSync(file, after);
        }
        return after !== before;
      }),
  );
  console.log(
    changed.length === 0
      ? 'Every widget walkthrough is current.'
      : `Rewrote ${changed.length} page(s):\n${changed.map((f) => `  ${path.relative(ROOT_DIR, f)}`).join('\n')}`,
  );
}

function steps(dirs: string[], id: string): void {
  const dir = dirs.find((d) => fs.existsSync(widgetSpecPath(d, id)));
  if (!dir) {
    throw new Error(`no widgets/${id}.json in ${dirs.join(', ')}`);
  }
  console.log(framesToMarkdown(readWidgetSpec(dir, id)));
}

function main(): void {
  const args = process.argv.slice(2);
  const projectFlag = args.indexOf('--project');
  const projectId = projectFlag === -1 ? undefined : args[projectFlag + 1];
  const positional = args.filter(
    (_, i) =>
      projectFlag === -1 || (i !== projectFlag && i !== projectFlag + 1),
  );
  const [command, id] = positional;
  const dirs = docsDirs(projectId);

  if (command === 'sync') {
    sync(dirs);
  } else if (command === 'steps' && id) {
    steps(dirs, id);
  } else {
    console.error(
      'usage: pnpm widgets sync [--project <id>]\n       pnpm widgets steps <id> [--project <id>]',
    );
    process.exit(2);
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
