# VisualWrapper

VisualWrapper transforms learning material into structured knowledge and visual learning experiences.

## Structure

- `src/mcp/` — MCP server
- `src/knowledge/` — schema and validation
- `src/visualization/` — view models
- `src/learning/` — future practice logic
- `src/database/` — future persistence adapters
- `ui/` — React frontend
- `skills/` — future ChatGPT extraction instructions
- `tests/` — automated tests

## Local development

Requires Node.js 22+.

```bash
npm install
npm run check
npm run build
npm run dev
```

The development MCP endpoint is `http://localhost:3000/mcp`, with a `GET /health` endpoint. A `visualwrapper.ping` tool is registered.

**Deployment:** Import the GitHub repository into Vercel, use Node.js 22, and deploy. The stateless MCP endpoint is `/mcp`; the build embeds React assets in the HTML resource. Verify the endpoint and UI in ChatGPT before using it.

**Security:** The initial MCP endpoint is not authenticated. Do not expose it publicly or store student documents before implementing authentication, origin checks, and access control.

## POC scope

The first stage adds the code scaffold only. Document extraction, database integration, ChatGPT connector registration, and remote deployment verification remain future work. The initial MCP App resource is a connection-test UI only.
