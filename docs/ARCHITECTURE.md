# Architecture and integration

`bin/note-evidence.js` reads bounded UTF-8 streams (1 MiB), invokes the library with an explicit calendar date, and emits JSON. Output includes source excerpts; treat it as at least as sensitive as the input. Do not stream it into centralized logs unless authorized.

`src/index.js` is the library entry point and validates dates and source bounds. `src/organization.js` is the extracted deterministic organization logic. The library uses no network, model calls, persistence, or clock lookup. It never changes a source note; apply or retain derived metadata separately.

## API

| Function | Inputs | Returns |
|---|---|---|
| `classify` | Source string and calendar-day string | Object with `category`, `tags`, `project`, `commitments`, `review`, `suppressed`. Each commitment has `action`, `due`, `dueText`, `evidence`, `reference`. |
| `relationship` | Two metadata objects | Short explanation for same project or at least two overlapping tags, else `null`. |
| `refine` | Trusted base from `classify`; proposed `{category,tags,project,review}` | Normalized proposal merged into base, preserving commitments, or `null`. |
| `refineWithContext` | Same base and proposed metadata plus optional rationale/links, current authorized `{id,source}`, async authorized lookup | Result with optional validated links, or `null`; lookup errors propagate. |

Input and date validation can throw; handle failures at your adapter boundary. A link contains `{target, explanation, sourceEvidence, targetEvidence}`. Link checks cap the list at eight and reject duplicates, self-links, and invented excerpts. Exact quotes can still be misleading; request human review where meaning or effect matters.

## For agent or MCP integrators

Treat an agent draft as untrusted. Authenticate before calling this module. Read the current note inside the active workspace, bind lookup to that same workspace and the actor's permissions, and return `null` when access is not allowed. The module cannot verify what a caller's lookup authorizes. Log proposal decisions without raw excerpts unless explicitly appropriate. Escape values when rendering. Do not send output to a model or shared service unless authorized. This project does not implement MCP or provide credentials or an endpoint.

The heuristics use English cue words and do not infer relative dates. They may miss commitments, misclassify notes, or find quoted text whose surrounding context contradicts the proposal.

### Minimal host integration

Start with an existing authorized note view. The host obtains the current note and a small set of visible candidate targets; it converts each to a plain-text string. Call `classify` on the current text, then pass the proposed link and a lookup over only that visible set to `refineWithContext`. Put a successful proposal in a review queue alongside both excerpts. Do not create a link or update a note until the user or trusted policy approves it. This path is exercised in `examples/refine.mjs`.

The first release has no MCP server or SDK dependency. If a real client needs a protocol adapter later, begin with local stdio: accept only explicitly supplied note text for classification and explicitly supplied note pairs for validation. Do not introduce local-file lookup, network retrieval, or arbitrary tool-driven search just to expose these operations. Validate a client use case before committing to an adapter.
