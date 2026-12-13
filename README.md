# Note Evidence

Extract checkable actions and dates from a plain-text note without rewriting it or calling a model. Note Evidence returns JSON, including excerpts from the original note, so a reader can check a suggested action before acting on it.

Consider a review queue for meeting notes: send an explicit calendar deadline to a draft task list, keep a relative deadline in the review queue, and show the original line in both cases. Nothing is scheduled or linked automatically.

## Try the review-queue example

Requires Node.js 22 or newer. From the project directory:

```sh
node bin/note-evidence.js --date 2027-01-01 examples/sample.txt
```

The synthetic note contains these lines:

```text
Project: River Sensor
Action: Compare the baseline readings by 2027-01-16.
TODO: Label the calibration kit by next week.
```

The result includes:

| Candidate action | Due date | Evidence in the source |
|---|---|---|
| Compare the baseline readings | 2027-01-16 | `Action: Compare the baseline readings by 2027-01-16.` |
| Label the calibration kit | Unresolved | `TODO: Label the calibration kit by next week.` |

The unresolved due date is `null`; the note's `review` flag is `true`. The reference date is recorded, not used to guess what “next week” means. Read a UTF-8 note from stdin by passing `-` or omitting the filename. Input is capped at 1 MiB.

## Try in a browser

Build the static demo with `node scripts/build-demo.mjs`. The output directory must not exist yet; for another build use a fresh name, such as `node scripts/build-demo.mjs .demo-site-2`. Serve the resulting `.demo-site/` directory with a local static server, then open its index page over HTTP. For example, if Python 3 is installed:

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory .demo-site
```

Open `http://127.0.0.1:8765/`. It runs the same rule engine as the CLI. The synthetic sample is editable, and a second panel validates an explicitly supplied note pair. The demo code does not upload or persist note text. A hosted demo is not available during private review. Hosting providers may log ordinary request metadata such as IP addresses; never paste sensitive notes into a hosted demo.

![Browser demo showing a verified calendar deadline, a relative deadline marked unresolved, and two matching source quotes](docs/note-evidence-demo.png)

## Use the library from Node.js

Install the checked-out source as a local dependency in your own project:

```sh
npm install ../note-evidence --ignore-scripts
```

```js
import { classify } from 'note-evidence';

const result = classify(
  'Project: River Sensor\nTODO: Calibrate the probe by 2027-01-16.',
  '2027-01-01',
);
const [candidate] = result.commitments;
console.log(candidate.due, candidate.evidence);
```

Run `npm run demo` for a second example: a proposed link is accepted only if two exact excerpts occur in the original notes. The app supplies a lookup that can see only the permitted target notes. Matching excerpts are evidence of what the notes say, not proof that a proposed explanation is sound.

## Scope

- Deterministic English-language heuristics for categories, tags, project labels, commitments and shared topics.
- Validation of proposed metadata and links without altering source notes.
- No accounts, remote service, background jobs, database, or runtime dependencies.
- Not an MCP server or an authorization layer. An agent or MCP adapter must authenticate users and scope note access itself. See [architecture and integration](docs/ARCHITECTURE.md).
- The JSON can contain private note text. Share or log it only where the original text may be shared.

## Development

Run `npm test` and `npm run demo`. Use synthetic notes in examples, issues and pull requests. See [contributing](CONTRIBUTING.md), [security](SECURITY.md), [roadmap](ROADMAP.md) and [changes](CHANGELOG.md).

Version: `0.1.0-rc.2`. Distributed from source; not published on npm. The package metadata keeps registry publication disabled.
