import type { DistrictId } from '@/config/estate';

export type TenetId =
  | 'early'
  | 'failure'
  | 'constraint'
  | 'evidence'
  | 'source'
  | 'upstream';

export interface Tenet {
  id: TenetId;
  title: string;
  gist: string;
  quote: string;
  quoteFrom: string;
  quoteHref: string;
  /** Hotspot where the tenet is earned. */
  at: string;
}

const blob = (repo: string, file: string) =>
  `https://github.com/${repo}/blob/main/${file}`;

export const TENETS: Tenet[] = [
  {
    id: 'early',
    title: 'Decide it early',
    gist: 'If the compiler can settle it, nobody pays for it at run time.',
    quote:
      'Its primary objective is to replace reflection-based object serialization and runtime schema discovery',
    quoteFrom: 'Parquet.SourceGenerator, vision',
    quoteHref: blob('rtkelly-labs/Parquet.SourceGenerator', 'docs/vision.md'),
    at: 'parquet-sourcegenerator',
  },
  {
    id: 'failure',
    title: 'Put failure in the signature',
    gist: 'Say what can go wrong in the type, where the caller has to see it.',
    quote:
      "Failure is part of what a function does, so it belongs in the function's signature.",
    quoteFrom: 'Resultful, vision',
    quoteHref: blob('Resultful/Resultful', 'docs/vision.md'),
    at: 'resultful',
  },
  {
    id: 'constraint',
    title: "Ban, don't advise",
    gist: 'Make the good path the only one that builds. Signs get ignored.',
    quote: "Ban, don't advise.",
    quoteFrom: 'foundations, vision',
    quoteHref: blob('rtkelly-labs/foundations', 'VISION.md'),
    at: 'diffra-guardrails',
  },
  {
    id: 'evidence',
    title: 'Show the evidence',
    gist: 'Measure the change, show it plainly, and leave the verdict to people.',
    quote: 'Surface, do not enforce',
    quoteFrom: 'Diffra, vision',
    quoteHref: blob('rtkelly-labs/Diffra', 'docs/vision.md'),
    at: 'diffra',
  },
  {
    id: 'source',
    title: 'One source, many surfaces',
    gist: 'Decide a thing in one place and generate every copy of it.',
    quote: 'A colour originates exactly once',
    quoteFrom: 'design-system, README',
    quoteHref: blob(
      'rtkelly-labs/design-system',
      'packages/design-system/README.md',
    ),
    at: 'design-system',
  },
  {
    id: 'upstream',
    title: 'Carry little, give it back',
    gist: "Keep your changes small and hand them back on upstream's terms.",
    quote:
      'Keep a fork as upstream plus a short stack of recorded changes, rebaselined deliberately and retired as upstream takes them.',
    quoteFrom: 'Anabranch',
    quoteHref: 'https://github.com/rtkelly-labs/anabranch',
    at: 'anabranch',
  },
];

export type ItemId = 'sample' | 'schema' | 'rail' | 'slip' | 'patch';

export const ITEMS: Record<ItemId, { name: string; note: string }> = {
  sample: {
    name: 'telemetry.parquet',
    note: 'A sealed crate. Someone who can read schemas would know its shape.',
  },
  schema: {
    name: 'Schema plate',
    note: 'Every column, every type. The press on the Lakefront takes these.',
  },
  rail: {
    name: 'Pinned rail',
    note: 'Stamped with one exact commit. Fits the crossing in the Undercity.',
  },
  slip: {
    name: 'Weigh slip',
    note: 'What one pull request weighed. The evidence lab wants a reading.',
  },
  patch: {
    name: 'Carried patch',
    note: 'One small change to a library someone else owns. The lock-keeper on the Railyard handles these.',
  },
};

export interface CityState {
  district: DistrictId;
  items: ItemId[];
  tenets: TenetId[];
  met: string[];
  lit: boolean;
}

export const NEW_GAME: CityState = {
  district: 'square',
  items: [],
  tenets: [],
  met: [],
  lit: false,
};

export interface Effect {
  give?: ItemId;
  take?: ItemId;
  tenet?: TenetId;
  travel?: DistrictId;
  light?: boolean;
}

export interface Choice {
  label: string;
  /** Next node. Omitted: the conversation ends. */
  to?: string;
  effect?: Effect;
  when?: (state: CityState) => boolean;
}

export interface DialogueNode {
  text: string;
  choices: Choice[];
}

export interface Talk {
  speaker: string;
  entry: (state: CityState) => string;
  nodes: Record<string, DialogueNode>;
}

const has = (item: ItemId) => (s: CityState) => s.items.includes(item);
const lacks = (item: ItemId) => (s: CityState) => !s.items.includes(item);
export const holds = (s: CityState, tenet: TenetId) => s.tenets.includes(tenet);

const bye = (label = 'Move on'): Choice => ({ label });

const exit = (speaker: string, text: string, to: DistrictId, go: string) => ({
  speaker,
  entry: () => 'start',
  nodes: {
    start: {
      text,
      choices: [{ label: go, effect: { travel: to } }, bye('Stay here')],
    },
  },
});

export const TALKS: Record<string, Talk> = {
  porter: {
    speaker: 'PORTER-7',
    entry: (s) =>
      s.lit
        ? 'lit'
        : s.tenets.length === 6
          ? 'ready'
          : s.met.includes('porter')
            ? 'again'
            : 'start',
    nodes: {
      start: {
        text: 'New here? Good timing. The Spire went dark, and it runs on six principles. The people who build this city still work by them. Go and ask.',
        choices: [
          { label: 'Where do I start?', to: 'where' },
          { label: 'What is this place?', to: 'what' },
        ],
      },
      what: {
        text: "Ryan Kelly's projects, with streets. Every workshop is a real repository, and whoever is at the counter can tell you what it does and send you to its docs.",
        choices: [{ label: 'And the six principles?', to: 'where' }],
      },
      where: {
        text: 'One is right here in the Square: ask at the paint shop. The Lakefront has one, the Railyard has two, and the Undercity has two. The transit map goes everywhere, if walking is not your thing.',
        choices: [bye('On it')],
      },
      again: {
        text: 'Still dark up there. Try anyone with a yellow marker over their door.',
        choices: [{ label: 'Remind me where', to: 'where' }, bye()],
      },
      ready: {
        text: 'You have all six. The Spire door is behind me. I would do it myself, but I have no hands.',
        choices: [bye('I will see to it')],
      },
      lit: {
        text: 'Look at that. Stay as long as you like. The docs are open all hours.',
        choices: [bye()],
      },
    },
  },

  'design-system': {
    speaker: 'Hue, painter',
    entry: (s) => (holds(s, 'source') ? 'done' : 'start'),
    nodes: {
      start: {
        text: 'Look at the signs on this square. Four shops, one cyan, and no two match. Each shop mixed its own. What would you do?',
        choices: [
          { label: 'Repaint each sign by hand', to: 'hand' },
          { label: 'Mix it once and paint every sign from that', to: 'once' },
          { label: 'Pick a new colour', to: 'fresh' },
        ],
      },
      hand: {
        text: 'I did that last month. And the month before. By the fourth sign I have forgotten the first.',
        choices: [{ label: 'Try something else', to: 'start' }],
      },
      fresh: {
        text: 'Then I have four wrong versions of a new colour.',
        choices: [{ label: 'Try something else', to: 'start' }],
      },
      once: {
        text: 'One pot. Websites, terminals, diagrams, slides: all generated from it, all checked against it. Look up, the signs already agree.',
        choices: [
          {
            label: 'Take the principle',
            effect: { tenet: 'source' },
            to: 'done',
          },
        ],
      },
      done: {
        text: 'I paint this city twice, you know. Once for the dark and once for the light, and neither is a copy of the other. Switch your system theme and see.',
        choices: [bye()],
      },
    },
  },

  blog: {
    speaker: 'Static, on air',
    entry: () => 'start',
    nodes: {
      start: {
        text: 'You are listening to ryankelly.dev. Long reads by day. When there is a talk on, the whole audience joins from their phones to react, ask and vote.',
        choices: [{ label: 'What gets written about?', to: 'about' }, bye()],
      },
      about: {
        text: 'Whatever the rest of this city is building, mostly, and what went wrong on the way.',
        choices: [bye('Stay tuned')],
      },
    },
  },

  'mermaid-toolkit': {
    speaker: 'Marlow, signwriter',
    entry: () => 'start',
    nodes: {
      start: {
        text: 'Diagrams. Other shops ship you the whole workshop and draw the picture in your browser. I draw it before you arrive, so all you receive is the picture.',
        choices: [{ label: 'And if I cannot see it?', to: 'ascii' }, bye()],
      },
      ascii: {
        text: 'Then I hand you the same flowchart in plain text. Boxes, lines, arrows. Terminals and screen readers get a drawing too.',
        choices: [bye()],
      },
    },
  },

  mazes: {
    speaker: 'Arcade cabinet',
    entry: () => 'start',
    nodes: {
      start: {
        text: 'INSERT COIN. Three ways to grow a maze, as many floors as you like, and a solver that shows its working. The oldest machine on the square, and it still runs.',
        choices: [bye('Maybe later')],
      },
    },
  },

  spire: {
    speaker: 'The Spire',
    entry: (s) => (s.lit ? 'lit' : s.tenets.length === 6 ? 'ready' : 'locked'),
    nodes: {
      locked: {
        text: 'Six empty sockets in a dead door. Each is cut to the shape of an idea. You do not have them all yet.',
        choices: [bye('Keep looking')],
      },
      ready: {
        text: 'All six fit. Something deep in the tower starts to turn.',
        choices: [
          { label: 'Light the Spire', effect: { light: true }, to: 'lit' },
          bye('Not yet'),
        ],
      },
      lit: {
        text: 'The Spire is lit. Decide it early. Put failure in the signature. Ban, do not advise. Show the evidence. One source, many surfaces. Carry little, and give it back.',
        choices: [bye('Back to the city')],
      },
    },
  },

  'lake-net': {
    speaker: 'Dr. Floe, glaciologist',
    entry: () => 'start',
    nodes: {
      start: {
        text: 'Iceberg. Table format, not weather. If you wrote C# you used to hand your writes to Python or Spark. Out here you commit to the table yourself.',
        choices: [
          { label: 'Is it ready?', to: 'ready' },
          { label: 'What is under the waterline?', to: 'under' },
          bye(),
        ],
      },
      ready: {
        text: 'Exploratory. Not for production writes yet. I would rather say so on the sign than have you find out on the ice.',
        choices: [
          { label: 'What is under the waterline?', to: 'under' },
          bye(),
        ],
      },
      under: {
        text: 'Snapshots, manifests, branches, merges. Every write is one atomic snapshot, and if somebody got there first it plans again.',
        choices: [bye()],
      },
    },
  },

  'parquet-js': {
    speaker: 'Ferry clerk',
    entry: (s) =>
      s.items.includes('sample') ||
      s.items.includes('schema') ||
      holds(s, 'early')
        ? 'after'
        : 'start',
    nodes: {
      start: {
        text: 'Browser ferry. DuckDB-Wasm on board, so we query files where they float and fetch only the bytes we need. Somebody left a crate behind: telemetry.parquet. Want it?',
        choices: [
          { label: 'Take the crate', effect: { give: 'sample' }, to: 'after' },
          bye('Leave it'),
        ],
      },
      after: {
        text: 'That crate is sealed, but the optician along the quay can read what is in one just by looking at it.',
        choices: [bye()],
      },
    },
  },

  'arrow-sourcegenerator': {
    speaker: 'Fletch, crane operator',
    entry: () => 'start',
    nodes: {
      start: {
        text: 'I move Arrow. Your model on one side, a RecordBatch on the other, and back again. The lift is worked out when you compile, so nothing is guessed in mid-air.',
        choices: [{ label: 'Can I use it?', to: 'use' }, bye()],
      },
      use: {
        text: 'Not released yet. The flat shapes lift fine. Structs, lists and maps are next on the hook.',
        choices: [bye()],
      },
    },
  },

  'lake-parquet': {
    speaker: 'Weir, pump-house keeper',
    entry: (s) =>
      s.items.includes('patch') || holds(s, 'upstream') ? 'after' : 'start',
    nodes: {
      start: {
        text: 'This water is Parquet.Net, and almost all of it is their work. I add a few recorded changes, mostly ones Iceberg needs. If you do not need those, drink upstream.',
        choices: [
          { label: 'What happens to your changes?', to: 'patch' },
          bye(),
        ],
      },
      patch: {
        text: 'Ideally? They leave. Here is one that is ready. Take it to the lock-keeper on the Railyard. She knows how upstream likes to be asked.',
        choices: [
          { label: 'Take the patch', effect: { give: 'patch' }, to: 'after' },
          bye('Not now'),
        ],
      },
      after: {
        text: 'One fewer thing to carry. That is the job: hold a change for as long as it is needed, and no longer.',
        choices: [bye()],
      },
    },
  },

  'parquet-typeprovider': {
    speaker: 'Iris, optician',
    entry: (s) =>
      s.items.includes('schema') || holds(s, 'early')
        ? 'after'
        : s.items.includes('sample')
          ? 'sample'
          : 'start',
    nodes: {
      start: {
        text: 'I look at a Parquet file and tell you its types while you are still typing. F# only, for now. Bring me a file and I will show you.',
        choices: [bye('I will find one')],
      },
      sample: {
        text: 'A crate! Hold it to the light. Timestamp, string, double, all there in the footer. No need to open it.',
        choices: [
          {
            label: 'Have the schema cut into a plate',
            effect: { take: 'sample', give: 'schema' },
            to: 'after',
          },
          bye('Keep the crate'),
        ],
      },
      after: {
        text: 'A schema is most useful before you need it. The press next door will know what to do with yours.',
        choices: [bye()],
      },
    },
  },

  'parquet-sourcegenerator': {
    speaker: 'Roz, press operator',
    entry: (s) =>
      holds(s, 'early')
        ? 'done'
        : s.items.includes('schema')
          ? 'plate'
          : 'start',
    nodes: {
      start: {
        text: 'Jammed again. The old line inspects every record as it passes: what are you, what are you, what are you. It could know the answer before the belt moves, if I had a schema plate.',
        choices: [
          { label: 'Who cuts those?', to: 'hint' },
          bye('I will look out for one'),
        ],
      },
      hint: {
        text: 'The optician next door. She needs a file to read from, though. The ferry clerk always has a spare.',
        choices: [bye()],
      },
      plate: {
        text: 'That is the plate. Fit it now and the press is cut to your exact shape. No looking, no guessing.',
        choices: [
          {
            label: 'Fit the plate',
            effect: { take: 'schema', tenet: 'early' },
            to: 'done',
          },
        ],
      },
      done: {
        text: 'Hear that? Nothing being inspected. Generated readers and writers, no reflection, fine under Native AOT. The work was all done before the belt moved.',
        choices: [bye()],
      },
    },
  },

  resultful: {
    speaker: 'Hollis, signalman',
    entry: (s) => (holds(s, 'failure') ? 'done' : 'start'),
    nodes: {
      start: {
        text: 'Two tracks out of here, one for success and one for failure. The old driver only believed in the first. Take the lever for me? Three trains.',
        choices: [{ label: 'Take the lever', to: 'one' }, bye('Not today')],
      },
      one: {
        text: 'First train: ParseInt("42"). Which track?',
        choices: [
          { label: 'Success', to: 'two' },
          { label: 'Failure', to: 'oneWrong' },
        ],
      },
      oneWrong: {
        text: 'That one was a perfectly good number. No need to be gloomy. Again.',
        choices: [{ label: 'Reset the points', to: 'one' }],
      },
      two: {
        text: 'Second: ParseInt("12a"). Which track?',
        choices: [
          { label: 'Success, and hope', to: 'twoWrong' },
          { label: 'Failure, with the reason on board', to: 'three' },
          { label: 'Throw it off the bridge', to: 'twoThrow' },
        ],
      },
      twoWrong: {
        text: 'And three stations later someone finds a null where a number should be. Again.',
        choices: [{ label: 'Reset the points', to: 'two' }],
      },
      twoThrow: {
        text: 'That is an exception. Keep those for bugs. Bad input is a thing you expected. Again.',
        choices: [{ label: 'Reset the points', to: 'two' }],
      },
      three: {
        text: 'Last one is already on the failure track, and the next step is "must be above zero". What do we do with it?',
        choices: [
          { label: 'Run the step anyway', to: 'threeWrong' },
          { label: 'Skip the step and let it ride through', to: 'won' },
        ],
      },
      threeWrong: {
        text: 'There is no number on that train to check. Again.',
        choices: [{ label: 'Reset the points', to: 'three' }],
      },
      won: {
        text: 'And it arrives with its reason intact. Nobody had to write an if. You see it now: the failure was on the timetable all along.',
        choices: [
          {
            label: 'Take the principle',
            effect: { tenet: 'failure' },
            to: 'done',
          },
        ],
      },
      done: {
        text: 'If it can fail, its type says so. If it cannot, its type does not pretend it might.',
        choices: [bye()],
      },
    },
  },

  'union-assertions': {
    speaker: 'Ticket inspector',
    entry: () => 'start',
    nodes: {
      start: {
        text: 'Tickets. This one says string or int. So which is it? I check which case you hold and what is in it, and if I am wrong I say what I expected and what I found.',
        choices: [{ label: 'Whose uniform is that?', to: 'uniform' }, bye()],
      },
      uniform: {
        text: 'FluentAssertions today. More are planned. I wear whatever your tests already wear.',
        choices: [bye()],
      },
    },
  },

  matchmark: {
    speaker: 'Tally, joiner',
    entry: () => 'start',
    nodes: {
      start: {
        text: 'Before you take two timbers apart you score a line across both. Match marks. Later you line them up and it fits exactly. I do that with APIs.',
        choices: [{ label: 'What makes the marks?', to: 'marks' }, bye()],
      },
      marks: {
        text: 'The spec. Server, client, fake and tests all carry its marks. Leave out a documented outcome and it does not compile. Return one that is not documented and you cannot even write it.',
        choices: [{ label: 'Is it for sale?', to: 'sale' }, bye()],
      },
      sale: {
        text: 'Prototype. You may look, and you may pack it to a local feed. Nothing is published.',
        choices: [bye()],
      },
    },
  },

  anabranch: {
    speaker: 'Brook, lock-keeper',
    entry: (s) =>
      holds(s, 'upstream')
        ? 'done'
        : s.items.includes('patch')
          ? 'patch'
          : 'start',
    nodes: {
      start: {
        text: 'This channel left the main river a while back. It runs alongside, then it joins again. That is the part people forget with a fork. Are you carrying anything of theirs?',
        choices: [{ label: 'Not yet', to: 'hint' }],
      },
      hint: {
        text: 'The pump-house on the Lakefront usually has a change ready to go home.',
        choices: [bye()],
      },
      patch: {
        text: 'A patch for upstream. How shall we send it?',
        choices: [
          { label: 'Everything we have, in one big barge', to: 'barge' },
          { label: 'This one change, with its evidence', to: 'small' },
          { label: 'Keep it. It is ours now', to: 'keep' },
        ],
      },
      barge: {
        text: 'It will sit at their gate until it sinks. Somebody has to read all that, and they have day jobs.',
        choices: [{ label: 'Think again', to: 'patch' }],
      },
      keep: {
        text: 'Then you carry it through every flood from now on. So will whoever has this job after you.',
        choices: [{ label: 'Think again', to: 'patch' }],
      },
      small: {
        text: 'One change, one record, sent by a person, on their terms. Mind the gates.',
        choices: [
          {
            label: 'Open the lock',
            effect: { take: 'patch', tenet: 'upstream' },
            to: 'done',
          },
        ],
      },
      done: {
        text: 'Gone home. The channel is a little emptier, which is how you know it is working.',
        choices: [bye()],
      },
    },
  },

  foundations: {
    speaker: 'Mason, site foreman',
    entry: (s) =>
      s.items.includes('rail') || holds(s, 'constraint') ? 'after' : 'start',
    nodes: {
      start: {
        text: 'Everything up there stands on this slab. Same analyzers, same lint, same CI. Warnings are errors. If there is a better tool, I take the worse one away.',
        choices: [{ label: 'Is that not a bit strict?', to: 'strict' }, bye()],
      },
      strict: {
        text: 'You can argue with me once, here, or with a reviewer every week. Take this rail. The crossing along the way needs one. It is pinned to an exact commit, so it will not move on you.',
        choices: [
          { label: 'Take the rail', effect: { give: 'rail' }, to: 'after' },
          bye('Too heavy'),
        ],
      },
      after: {
        text: 'Pinned, never implicit. When you want the new one, you ask for the new one.',
        choices: [bye()],
      },
    },
  },

  'diffra-guardrails': {
    speaker: 'Gable, crossing guard',
    entry: (s) => (holds(s, 'constraint') ? 'done' : 'start'),
    nodes: {
      start: {
        text: 'They keep wandering off the walkway. People, and lately a lot of agents. They mean well. How do we stop it?',
        choices: [
          { label: 'Put up a sign: PLEASE KEEP LEFT', to: 'sign' },
          { label: 'Write a longer sign', to: 'longer' },
          {
            label: 'Bolt down a rail',
            to: 'norail',
            when: lacks('rail'),
          },
          { label: 'Bolt down the pinned rail', to: 'rail', when: has('rail') },
        ],
      },
      sign: {
        text: 'There is one. There are eleven. They walk past them reading something else.',
        choices: [{ label: 'Something firmer', to: 'start' }],
      },
      longer: {
        text: 'We tried a longer sign. Now they do not read it for longer.',
        choices: [{ label: 'Something firmer', to: 'start' }],
      },
      norail: {
        text: 'Now you are talking. I do not have one, though. The foreman by the stairs does.',
        choices: [bye('I will ask')],
      },
      rail: {
        text: 'Look at them go. Nobody is reading anything, and nobody is in the canal. The right path is just where your feet land.',
        choices: [
          {
            label: 'Take the principle',
            effect: { take: 'rail', tenet: 'constraint' },
            to: 'done',
          },
        ],
      },
      done: {
        text: 'I do this for tests, by trade. Short, one purpose, clear about why they failed. And I drop any rule that does not earn its keep.',
        choices: [bye()],
      },
    },
  },

  'github-actions': {
    speaker: 'Weighbridge clerk',
    entry: (s) =>
      s.items.includes('slip') || holds(s, 'evidence') ? 'after' : 'start',
    nodes: {
      start: {
        text: 'Pull requests roll on, I read the dial. Files, lines, characters. No opinions and no models, so the same load always gives the same number. Want a slip?',
        choices: [
          { label: 'Take a weigh slip', effect: { give: 'slip' }, to: 'after' },
          bye('No thanks'),
        ],
      },
      after: {
        text: 'If I cannot read part of the load, the slip says unknown. It never says zero.',
        choices: [bye()],
      },
    },
  },

  diffra: {
    speaker: 'Vesper, analyst',
    entry: (s) =>
      holds(s, 'evidence')
        ? 'done'
        : s.items.includes('slip')
          ? 'slip'
          : 'start',
    nodes: {
      start: {
        text: 'Tests, coverage, benchmarks, sizes. Every tool shouts in its own language. I write it all down and compare it with yesterday. Bring me a reading and I will show you.',
        choices: [{ label: 'Where do I get one?', to: 'hint' }, bye()],
      },
      hint: {
        text: 'The weighbridge, next door. The clerk hands out slips to anyone.',
        choices: [bye()],
      },
      slip: {
        text: 'Good. Before: 412 tests, 88% covered, 1.9 MB. After: 415 tests, 88% covered, 2.6 MB. What goes in the report?',
        choices: [
          { label: 'All of it, to be thorough', to: 'all' },
          { label: 'The size grew by 0.7 MB', to: 'size' },
          { label: 'Block the merge', to: 'block' },
        ],
      },
      all: {
        text: 'Then nobody finds the one line that matters. Again.',
        choices: [{ label: 'Look again', to: 'slip' }],
      },
      block: {
        text: 'Not my call. Maybe that 0.7 MB is the whole point of the change. I say what moved. They decide.',
        choices: [{ label: 'Look again', to: 'slip' }],
      },
      size: {
        text: 'One line, and it is the right one. Someone can make a decision with that.',
        choices: [
          {
            label: 'Take the principle',
            effect: { take: 'slip', tenet: 'evidence' },
            to: 'done',
          },
        ],
      },
      done: {
        text: 'And when nothing worth mentioning has changed, I say nothing at all.',
        choices: [bye()],
      },
    },
  },

  rig: {
    speaker: 'Sprocket, mechanic',
    entry: () => 'start',
    nodes: {
      start: {
        text: 'Everything starts on this bench. Scripts, half-ideas, things that only I need. When one grows its own tests and its own opinions, it moves out.',
        choices: [{ label: 'Does it ever empty?', to: 'empty' }, bye()],
      },
      empty: {
        text: 'No. That is how you know the city is still building.',
        choices: [bye()],
      },
    },
  },

  'to-lakefront': exit(
    'Tram west',
    'The Lakefront line. Cold air, and a smell of machine oil.',
    'lakefront',
    'Ride to the Lakefront',
  ),
  'to-railyard': exit(
    'Tram east',
    'The Railyard line. Two sets of tracks run side by side.',
    'railyard',
    'Ride to the Railyard',
  ),
  'to-undercity': exit(
    'Stairs down',
    'The steps go down to what the city stands on.',
    'undercity',
    'Go down',
  ),
  'to-square': exit(
    'Way back',
    'This way to Spire Square.',
    'square',
    'Back to the Square',
  ),
};

export function visibleChoices(node: DialogueNode, state: CityState) {
  return node.choices.filter((choice) => choice.when?.(state) ?? true);
}

export function applyEffect(state: CityState, effect?: Effect): CityState {
  if (!effect) return state;
  const { give, take, tenet, travel, light } = effect;
  let items = state.items;
  if (take) items = items.filter((item) => item !== take);
  if (give && !items.includes(give)) items = [...items, give];
  const tenets =
    tenet && !holds(state, tenet) ? [...state.tenets, tenet] : state.tenets;
  return {
    ...state,
    items,
    tenets,
    district: travel ?? state.district,
    lit: state.lit || light === true,
  };
}

export function meet(state: CityState, hotspot: string): CityState {
  return state.met.includes(hotspot)
    ? state
    : { ...state, met: [...state.met, hotspot] };
}

/** True when talking here now would move the main quest forward. */
export function isUrgent(state: CityState, hotspot: string): boolean {
  if (hotspot === 'porter') return !state.met.includes('porter');
  if (hotspot === 'spire') return state.tenets.length === 6 && !state.lit;
  const tenet = TENETS.find((t) => t.at === hotspot);
  return tenet !== undefined && !holds(state, tenet.id);
}

/** One line telling the player what to do next. */
export function objective(state: CityState): string {
  if (state.lit) return 'The Spire is lit. Explore, or read the docs.';
  if (state.tenets.length === 6) return 'Light the Spire in the Square.';
  const [item] = state.items;
  if (item) return ITEMS[item].note;
  if (state.tenets.length === 0) {
    return state.met.includes('porter')
      ? "Find the Spire's six principles."
      : 'Talk to PORTER-7 in the Square.';
  }
  return `Find ${6 - state.tenets.length} more of the Spire's six principles.`;
}

const SAVE_KEY = 'docs-city-v1';

export function loadGame(): CityState {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return NEW_GAME;
    const saved = JSON.parse(raw) as Partial<CityState>;
    const keep = <T extends string>(
      list: unknown,
      ok: (v: string) => boolean,
    ) => (Array.isArray(list) ? list.filter(ok) : []) as T[];
    return {
      district: ['square', 'lakefront', 'railyard', 'undercity'].includes(
        String(saved.district),
      )
        ? (saved.district as DistrictId)
        : 'square',
      items: keep<ItemId>(saved.items, (v) => Object.hasOwn(ITEMS, v)),
      tenets: keep<TenetId>(saved.tenets, (v) =>
        TENETS.some((t) => t.id === v),
      ),
      met: keep<string>(saved.met, (v) => Object.hasOwn(TALKS, v)),
      lit: saved.lit === true,
    };
  } catch {
    return NEW_GAME;
  }
}

export function saveGame(state: CityState): void {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be blocked; the game still works for this visit.
  }
}
