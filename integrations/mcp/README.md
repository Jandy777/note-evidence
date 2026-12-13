# Note Evidence MCP companion (optional preview)

Two local stdio tools for explicit text: **classify_note** returns note metadata and source quotes; **verify_note_quotes** checks if each supplied quote occurs verbatim in its corresponding supplied note. It does not verify a claim's truth, relevance, or access permission. No listening socket, network calls, storage, file lookup, vault access, or tool-controlled subprocess. Inputs are limited to 16 KiB UTF-8 per note and transport frames to 256 KiB. The independent library/CLI has no new dependencies.

Use Node 22 or later. In this directory run `npm ci --ignore-scripts` and `npm test`. The test uses the official pinned SDK client against the real stdio entrypoint with synthetic text. Do not launch through an unpinned npx package. Start on the same machine as the trusted MCP host using a locally installed Node executable and the absolute path to server.mjs. Neither client is configured automatically.

## Codex
```sh
codex mcp add note-evidence -- node /absolute/path/to/server.mjs
codex mcp list
```
[Official local STDIO setup](https://learn.chatgpt.com/docs/extend/mcp?surface=cli). This is not a ChatGPT web plugin.

## Hermes / Pandy
On the machine or container running the intended Hermes profile, use its profile-specific config:
```yaml
mcp_servers:
  note-evidence:
    command: node
    args:
      - /absolute/path/to/server.mjs
```
Restart that Hermes process. A local Windows path is not visible inside a remote Linux container. [Official Hermes setup](https://hermesagent.com/docs/user-guide/features/mcp).

## Synthetic smoke prompt
Use classify_note with text `Project: River Sensor\nTODO: Compare sample readings by 2027-04-01.` (the text contains a newline) and referenceDate `2027-03-01`. Expect a project label and an April 1 deadline with the source quote. Test verify_note_quotes with source `Compare sample readings under fixed load.`, target `The instrument recorded sample readings before noon.`, and quotes `Compare sample readings` and `recorded sample readings`; expect true. Change one quote to absent text and expect false.

## Privacy and Registry
The worker does not log or store text. The host and any model/service it uses can see supplied text and returned excerpts; its policy and logs still apply. Avoid sensitive or employer material, and enable only in a trusted profile. Egress during optional installation/audit goes to package registries; tool calls themselves are local. The command/path is trusted configuration, not supplied by a tool request.

The companion has no Registry listing, npm release, or remote deployment. The official Registry needs namespace authentication and at least one package, remote, or a real HTTPS setup page for a manual-install entry. For GitHub namespace authentication, confirm the current owner account and its `io.github.<username>/...` namespace. If later distributing via npm, satisfy the Registry package ownership check (mcpName). No publishable server.json is included because the approved public setup page/package does not yet exist. See [official requirements](https://github.com/modelcontextprotocol/registry/blob/main/docs/reference/server-json/official-registry-requirements.md).
