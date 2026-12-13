# Note Evidence

Extract checkable actions and dates from a plain-text note without rewriting it or calling a model. Note Evidence returns JSON, including excerpts from the original note, so a reader can check a suggested action before acting on it.

**[Try the interactive demo](https://jandy777.github.io/note-evidence/)** with synthetic notes. It runs locally in the tab after loading; no account or model key is needed.

## Five-minute quickstart

Requires Git and Node.js 22 or newer. There are no dependencies to install for these examples.

```sh
git clone https://github.com/Jandy777/note-evidence.git
cd note-evidence
node bin/note-evidence.js --date 2027-02-05 examples/meeting.md
node examples/review-queue.mjs
node examples/agent-review.mjs
```

### Meeting notes → review queue

[The synthetic meeting note](examples/meeting.md) mixes normal discussion with clearly marked actions. The [review-queue example](examples/review-queue.mjs) groups candidates by whether an exact calendar date was extracted:

| Candidate | Date | Queue |
|---|---|---|
| Verify the password-reset links | 2027-02-12 | Dated drafts |
| Ask the support team for feedback | Unresolved: “next Friday” | Needs review |
| Draft the release checklist | No deadline | Needs review |

Each candidate includes the original evidence line. Discussion and decisions are not tasks merely because they appear in the same note. The reference date is recorded, not used to guess relative dates. A dated draft is not approval to create a task.

### Agent suggestion → exact-quote check

[The agent example](examples/agent-review.mjs) simulates an agent proposing a link from the meeting to a support checklist. It accepts a pair of matching excerpts and rejects an altered quotation and a target outside the example's lookup scope. It makes no model calls or writes. In a real system, authenticate the caller and scope the lookup before passing it to this library. An exact match does not prove the agent's explanation is sound.

For a repeatable eval without a model call, try the [Promptfoo Echo replay](examples/promptfoo/README.md). Promptfoo is installed separately and is not a dependency of this library.

### Run the browser demo locally

Build it with `node scripts/build-demo.mjs` and serve the generated directory. If Python 3 is installed:

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory .demo-site
```

Open `http://127.0.0.1:8765/`. Use a fresh output directory for another build, for example `node scripts/build-demo.mjs .demo-site-2`. The demo does not upload or persist note text. The public host may log ordinary connection metadata such as IP addresses. Use synthetic data in the hosted demo.

![Browser demo extracting three synthetic meeting actions and verifying both excerpts of a proposed link](docs/note-evidence-demo.png)

## Use the library from Node.js

Install the checked-out source as a local dependency in your own project:

```sh
npm install ../note-evidence --ignore-scripts  # from a separate Node project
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

The public repository is the source of installation at this pre-release stage; there is no registry install. To read from stdin, pass `-` or omit the input filename. Notes must be UTF-8 and no larger than 1 MiB.

## Scope

- Deterministic English-language heuristics for categories, tags, project labels, commitments and shared topics.
- Validation of proposed metadata and links without altering source notes.
- No accounts, remote service, background jobs, database, or runtime dependencies.
- The library is not a server or an authorization layer. The [optional local MCP companion](https://github.com/Jandy777/note-evidence/tree/main/integrations/mcp) has its own dependencies and only processes the text you explicitly provide. The host still controls access and note handling. See [architecture and integration](docs/ARCHITECTURE.md).
- The JSON can contain private note text. Share or log it only where the original text may be shared.

## Development

Run `npm test` and `npm run demo`. Use synthetic notes in examples, issues and pull requests. See [contributing](CONTRIBUTING.md), [security](SECURITY.md), [roadmap](ROADMAP.md), [maintenance](docs/MAINTENANCE.md) and [changes](CHANGELOG.md).

Version: `0.1.0-rc.3`. Distributed from source; not published on npm. The package metadata keeps registry publication disabled.
