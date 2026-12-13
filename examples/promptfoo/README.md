# Replay an agent's note-link proposal in Promptfoo

An exact quotation proves only that the words are in the supplied note. This
synthetic fixture checks both quotations with Note Evidence, then deliberately
shows a misleading explanation that still passes the quotation check.

From this directory, use a separately installed, reviewed Promptfoo CLI:

```sh
PROMPTFOO_DISABLE_TELEMETRY=1 promptfoo eval -c promptfooconfig.yaml --no-share --no-cache
```

The Echo provider replays recorded text; there are no model calls or API keys.
Prompts, results, and fixture variables may be recorded by the evaluator, so use
synthetic notes here. The callback has no access to a vault or to notes beyond
the approved pair. It can also be called in Node without Promptfoo.

Verified with Promptfoo 0.127.0: exact pair matched, the altered quotation was rejected, and the misleading explanation with identical quotations still passed this mechanical check.

See [Echo](https://www.promptfoo.dev/docs/providers/echo/) and
[file-based JavaScript assertions](https://www.promptfoo.dev/docs/configuration/expected-outputs/javascript/).
