# Roadmap

1. Keep the core CLI predictable: preserve source excerpts, never guess relative
   dates, and ship reproducible tests across supported Node versions.
2. Verify the first npm build from the same reviewed source: package allowlist,
   clean install, import, installed CLI, GitHub provenance and an owned npm
   account. Do not claim a registry release before it exists.
3. Collect practical feedback on the meeting-note review queue and synthetic
   Promptfoo Echo replay. An independently reproduced integration is a stronger
   signal than stars or a directory listing.
4. Pilot the optional local stdio MCP companion with a trusted host and synthetic
   text. Keep hosts, dependencies and setup out of the core package. Consider a
   Registry listing only after public manual install instructions are verified.
5. Prioritize problems reported by actual users. Do not add model calls, a
   database, automatic task creation or a hosted MCP endpoint without a
   demonstrated need.
