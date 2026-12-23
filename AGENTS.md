<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Widgets

A widget is a step-through code explainer declared as data. Its state is a
script of steps in a JSON spec, not logic inside a component, so the same spec
drives the interactive player and a plain-Markdown walkthrough that GitHub and
agents read.

A page uses one with a marked block:

```md
<!-- widget: byte-range-query -->

...walkthrough, generated...

<!-- /widget -->
```

## Authored versus generated

| Authored, edit by hand | Generated, never edit |
|---|---|
| `<docsDir>/*.md` outside widget blocks | The walkthrough between `<!-- widget -->` markers (`pnpm widgets sync`) |
| `<docsDir>/widgets/<id>.json` specs | `src/data/**` (`pnpm ingest`) |

## Commands

```bash
pnpm widgets sync [--project <id>]        # rewrite walkthroughs from their specs
pnpm widgets steps <id> [--project <id>]  # print a widget's steps
pnpm ingest --local --project <id>        # refresh one project's src/data
```

## What fails the build

Ingest and `tests/widgets.test.ts` reject a spec with an unknown key, slot,
variant, line or diagram node; a step that focuses a hidden line; a block with
no spec; a widget used twice on one page; and a walkthrough that differs from what the spec generates. Each
error names the file and the JSON path. The fix for a stale walkthrough is
`pnpm widgets sync`.

The code (`src/lib/widgets/`): `spec.ts` parses and validates, `frames.ts`
resolves each step and writes the walkthrough, `blocks.ts` finds the markers,
`load.ts` ties them together for ingest. The player is
`src/components/widgets/WidgetPlayer.tsx`; diagram components load lazily
through `registry.ts`.
