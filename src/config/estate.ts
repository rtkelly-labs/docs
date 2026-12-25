export type DistrictId = 'square' | 'lakefront' | 'railyard' | 'undercity';

export interface District {
  id: DistrictId;
  name: string;
  theme: string;
  summary: string;
}

export const DISTRICTS: District[] = [
  {
    id: 'square',
    name: 'Spire Square',
    theme: 'Words and pictures',
    summary: 'How everything here looks, reads and explains itself.',
  },
  {
    id: 'lakefront',
    name: 'The Lakefront',
    theme: 'Columnar data',
    summary: 'Parquet, Arrow and Iceberg, for .NET and the browser.',
  },
  {
    id: 'railyard',
    name: 'The Railyard',
    theme: 'Contracts and failure',
    summary: 'Types, specs and forks that say what they mean.',
  },
  {
    id: 'undercity',
    name: 'The Undercity',
    theme: 'Build and evidence',
    summary: 'The rules, checks and tools everything above stands on.',
  },
];

export interface EstateProject {
  id: string;
  name: string;
  district: DistrictId;
  /** Where the project stands today, in its own README's terms. */
  status: string;
  stack: string;
  line: string;
  source: string;
  /** Route on this site, for projects whose docs are published here. */
  docs?: string;
  site?: { label: string; href: string };
}

/** Every public, active project. Private repositories must never be listed here. */
export const ESTATE: EstateProject[] = [
  {
    id: 'design-system',
    name: 'design-system',
    district: 'square',
    status: 'On npm',
    stack: 'TypeScript, React',
    line: 'One source of colour, type and form for every surface, with two separately drawn themes.',
    source: 'https://github.com/rtkelly-labs/design-system',
    site: {
      label: 'Storybook',
      href: 'https://design-system-storybook-ashen.vercel.app',
    },
  },
  {
    id: 'blog',
    name: 'ryankelly.dev',
    district: 'square',
    status: 'Live',
    stack: 'Next.js, Convex',
    line: 'The blog, plus a live-talk platform where the audience reacts, asks and votes.',
    source: 'https://github.com/rtkelly13/blog',
    site: { label: 'Read the blog', href: 'https://ryankelly.dev' },
  },
  {
    id: 'mermaid-toolkit',
    name: 'mermaid-toolkit',
    district: 'square',
    status: 'In use',
    stack: 'TypeScript',
    line: 'Mermaid diagrams compiled to SVG at build time, with an ASCII version for everything else.',
    source: 'https://github.com/rtkelly-labs/mermaid-toolkit',
  },
  {
    id: 'mazes',
    name: '3D Mazes',
    district: 'square',
    status: 'Live demo',
    stack: 'C#, Godot',
    line: 'Multi-level mazes, generated and then solved in front of you.',
    source: 'https://github.com/rtkelly13/ProceduralGeneration3DMazes',
    site: { label: 'Play it', href: 'https://maze.ryankelly.dev' },
  },
  {
    id: 'lake-net',
    name: 'Lake.NET',
    district: 'lakefront',
    status: 'Exploratory',
    stack: 'C#',
    line: 'Apache Iceberg for .NET: commit to a table directly from C#.',
    source: 'https://github.com/rtkelly-labs/Lake.NET',
  },
  {
    id: 'parquet-js',
    name: 'Parquet.JS & Web Tools',
    district: 'lakefront',
    status: 'Guides',
    stack: 'TypeScript, WASM',
    line: 'Reading Parquet in the browser with DuckDB-Wasm and Arrow JS.',
    source: 'https://github.com/rtkelly-labs/docs',
    docs: '/parquet-js',
  },
  {
    id: 'arrow-sourcegenerator',
    name: 'Arrow.SourceGenerator',
    district: 'lakefront',
    status: 'Pre-0.1',
    stack: 'C#, Roslyn',
    line: 'Reflection-free mapping between ordinary .NET models and Apache Arrow.',
    source: 'https://github.com/rtkelly-labs/Arrow.SourceGenerator',
  },
  {
    id: 'lake-parquet',
    name: 'Lake.Parquet',
    district: 'lakefront',
    status: 'In development',
    stack: 'C#',
    line: 'Parquet.Net plus a short stack of recorded changes, mostly the ones Iceberg needs.',
    source: 'https://github.com/rtkelly-labs/Lake.Parquet',
  },
  {
    id: 'parquet-typeprovider',
    name: 'Parquet.TypeProvider',
    district: 'lakefront',
    status: 'In development',
    stack: 'F#',
    line: 'Point it at a Parquet file and the schema becomes F# types while you type.',
    source: 'https://github.com/rtkelly-labs/Parquet.TypeProvider',
    docs: '/parquet-typeprovider',
  },
  {
    id: 'parquet-sourcegenerator',
    name: 'Parquet.SourceGenerator',
    district: 'lakefront',
    status: 'On NuGet',
    stack: 'C#, Roslyn',
    line: 'Parquet readers and writers emitted at compile time, with no reflection.',
    source: 'https://github.com/rtkelly-labs/Parquet.SourceGenerator',
    docs: '/parquet-sourcegenerator',
  },
  {
    id: 'resultful',
    name: 'Resultful',
    district: 'railyard',
    status: 'On NuGet',
    stack: 'C#',
    line: 'Railway-oriented programming in idiomatic C#: success and failure are both values.',
    source: 'https://github.com/Resultful/Resultful',
  },
  {
    id: 'union-assertions',
    name: 'Union.Assertions',
    district: 'railyard',
    status: 'On NuGet',
    stack: 'C#',
    line: 'Assert which case a union holds, in the assertion library you already use.',
    source: 'https://github.com/Resultful/Union.Assertions',
  },
  {
    id: 'matchmark',
    name: 'Matchmark',
    district: 'railyard',
    status: 'Prototype',
    stack: 'C#, Roslyn',
    line: 'The OpenAPI document is the contract. Server, client, fake and tests must all line up with it.',
    source: 'https://github.com/rtkelly-labs/matchmark',
  },
  {
    id: 'anabranch',
    name: 'Anabranch',
    district: 'railyard',
    status: 'Being designed',
    stack: 'C#',
    line: 'Keep a fork as upstream plus a short stack of changes, each retired once upstream takes it.',
    source: 'https://github.com/rtkelly-labs/anabranch',
  },
  {
    id: 'foundations',
    name: 'foundations',
    district: 'undercity',
    status: 'In use',
    stack: 'MSBuild, TypeScript',
    line: 'Shared build, lint and CI baselines, pinned to one commit and checked for drift.',
    source: 'https://github.com/rtkelly-labs/foundations',
  },
  {
    id: 'diffra-guardrails',
    name: 'Diffra.Guardrails',
    district: 'undercity',
    status: 'Design stage',
    stack: 'Multi-language',
    line: 'Constraints that steer people and AI agents toward well-structured tests.',
    source: 'https://github.com/rtkelly-labs/Diffra.Guardrails',
  },
  {
    id: 'github-actions',
    name: 'github-actions',
    district: 'undercity',
    status: 'In use',
    stack: 'Python',
    line: 'Weighs a pull request and reports on it, with no model calls.',
    source: 'https://github.com/rtkelly-labs/github-actions',
  },
  {
    id: 'diffra',
    name: 'Diffra',
    district: 'undercity',
    status: 'Early alpha',
    stack: 'C#',
    line: 'Records what CI produced for every commit and shows what a pull request changed.',
    source: 'https://github.com/rtkelly-labs/Diffra',
  },
  {
    id: 'rig',
    name: 'rig',
    district: 'undercity',
    status: 'In use',
    stack: 'C#',
    line: 'The personal toolbox: things live here until they earn a repository of their own.',
    source: 'https://github.com/rtkelly13/rig',
  },
];

export interface Connection {
  from: string;
  to: string;
  /** Reads as a sentence: `from` + label + `to`. */
  label: string;
}

/** Real relationships, taken from the projects' manifests and READMEs. */
export const CONNECTIONS: Connection[] = [
  { from: 'lake-parquet', to: 'lake-net', label: 'was forked for' },
  {
    from: 'lake-net',
    to: 'parquet-sourcegenerator',
    label: 'is tested against files from',
  },
  { from: 'anabranch', to: 'lake-parquet', label: 'grew out of' },
  {
    from: 'diffra',
    to: 'parquet-sourcegenerator',
    label: 'was first proved on',
  },
  { from: 'diffra-guardrails', to: 'diffra', label: 'reports through' },
  { from: 'matchmark', to: 'resultful', label: 'has an adapter for' },
  { from: 'union-assertions', to: 'resultful', label: 'split off from' },
  { from: 'matchmark', to: 'foundations', label: 'uses checks from' },
  { from: 'diffra', to: 'foundations', label: 'uses checks from' },
  { from: 'lake-net', to: 'foundations', label: 'uses checks from' },
  {
    from: 'arrow-sourcegenerator',
    to: 'foundations',
    label: 'uses checks from',
  },
  { from: 'rig', to: 'foundations', label: 'uses checks from' },
  { from: 'github-actions', to: 'foundations', label: 'uses checks from' },
  { from: 'blog', to: 'design-system', label: 'is drawn with' },
  { from: 'rig', to: 'design-system', label: 'is drawn with' },
  { from: 'blog', to: 'mermaid-toolkit', label: 'draws diagrams with' },
];

export function getEstateProject(id: string): EstateProject | undefined {
  return ESTATE.find((project) => project.id === id);
}

export function connectionsOf(id: string): Connection[] {
  return CONNECTIONS.filter((c) => c.from === id || c.to === id);
}
