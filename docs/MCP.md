# MCP stdio adapter — Log Levels

This tool exposes a zero-dependency, local-first [Model Context Protocol](https://modelcontextprotocol.io/)
compatible JSON-RPC 2.0 stdio surface (`mcp.js`) over the exact same deterministic engine as the CLI and workbench.
No network calls, no runtime dependencies, no telemetry.

## Run

```bash
node mcp.js
```

Send one JSON-RPC 2.0 object per line on stdin; each response is one JSON line on stdout.

### Methods

- `initialize` → protocol version `2024-11-05`, `tools` capability and server info.
- `tools/list` → `analyze` and `check` with JSON Schema input definitions.
- `tools/call` with `params.name = "analyze" | "check"` and `params.arguments.input` → versioned JSON report as a text content block; `check` also returns `strictPass`.

### Example

```json
{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"analyze","arguments":{"input":"sample text"}}}
```

Invalid JSON returns `-32700`; unknown methods or tools return `-32601`. Exit codes, report schema
and severity weights remain identical to `cli.js`; see `docs/SPEC.md` for the full contract.
