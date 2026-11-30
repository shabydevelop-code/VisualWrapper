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

**Deployment note:** The React frontend can be built as a Vite static site. The MCP server currently uses a long-running Node.js HTTP listener and requires a compatible Node host; Vercel deployment of the MCP endpoint requires a separate serverless adapter. The included `vercel.json` is only a frontend build placeholder and is not a production deployment configuration.

**Security:** The initial MCP endpoint is not authenticated. Do not expose it publicly or store student documents before implementing authentication, origin checks, and access control.

## POC scope

The first stage adds the code scaffold only. Document extraction, database integration, ChatGPT connector registration, remote deployment, and an embedded MCP App UI remain future work.
