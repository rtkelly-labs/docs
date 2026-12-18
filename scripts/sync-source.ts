/**
 * Ingest a project from a remote branch rather than whatever a local checkout
 * happens to have: fetches the branch into a detached worktree of our own under
 * `temp/`, extracts any extra docs from other branches, then runs the ingest
 * with the project's env overrides pointing there.
 *
 *   tsx scripts/sync-source.ts --project proofmark \
 *     --repo ~/code/rtkelly-labs/Proofmark \
 *     --ref origin/rtkelly13/pm-33-engine \
 *     --extra origin/rtkelly13/pm-34-cli:docs/17-cli.md
 *
 * `--repo` defaults to the project's `localPathEnv`/`localPath` repository.
 * The worktree is read-only from our side: it is only ever reset to `--ref`.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getProject } from '../src/config/projects.js';

const ROOT_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

function args(name: string): string[] {
  const out: string[] = [];
  process.argv.forEach((a, i) => {
    if (a === `--${name}` && process.argv[i + 1]) out.push(process.argv[i + 1]);
  });
  return out;
}

function git(cwd: string, ...gitArgs: string[]): string {
  return execFileSync('git', gitArgs, { cwd, encoding: 'utf-8' }).trim();
}

const projectId = args('project')[0];
const project = projectId ? getProject(projectId) : undefined;
const ref = args('ref')[0];
if (!project || !ref) {
  console.error(
    'Usage: sync-source.ts --project <id> --ref <remote/branch> [--repo <path>] [--extra <ref>:<path>]...',
  );
  process.exit(1);
}

const repo = path.resolve(
  args('repo')[0] ??
    (project.localPathEnv && process.env[project.localPathEnv]) ??
    path.resolve(ROOT_DIR, project.localPath),
);
const [remote, ...branchParts] = ref.split('/');
const branch = branchParts.join('/');
const worktree = path.join(ROOT_DIR, 'temp', `${project.id}-src`);
const extrasDir = path.join(ROOT_DIR, 'temp', `${project.id}-extra`);

console.log(`Fetching ${remote} ${branch} in ${repo}`);
git(
  repo,
  'fetch',
  remote,
  `+refs/heads/${branch}:refs/remotes/${remote}/${branch}`,
);
const sha = git(repo, 'rev-parse', ref);

if (!fs.existsSync(path.join(worktree, '.git'))) {
  git(repo, 'worktree', 'add', '--detach', worktree, sha);
} else {
  git(worktree, 'checkout', '--detach', '--force', sha);
}
console.log(`✓ ${worktree} at ${ref} (${sha.slice(0, 7)})`);

fs.rmSync(extrasDir, { recursive: true, force: true });
fs.mkdirSync(extrasDir, { recursive: true });
const extraFiles: string[] = [];
for (const spec of args('extra')) {
  const [extraRef, file] = spec.split(':');
  const [extraRemote, ...extraBranch] = extraRef.split('/');
  git(
    repo,
    'fetch',
    extraRemote,
    `+refs/heads/${extraBranch.join('/')}:refs/remotes/${extraRef}`,
  );
  const out = path.join(extrasDir, path.basename(file));
  fs.writeFileSync(out, `${git(repo, 'show', `${extraRef}:${file}`)}\n`);
  extraFiles.push(out);
  console.log(`✓ ${file} from ${extraRef}`);
}

const env = { ...process.env };
if (project.localPathEnv) env[project.localPathEnv] = worktree;
if (project.extraDocsEnv)
  env[project.extraDocsEnv] = extraFiles.join(path.delimiter);
execFileSync(
  process.execPath,
  [
    path.join(ROOT_DIR, 'node_modules/tsx/dist/cli.mjs'),
    path.join(ROOT_DIR, 'scripts/ingest.ts'),
    '--local',
    '--project',
    project.id,
  ],
  { stdio: 'inherit', env },
);
