# VisualWrapper

VisualWrapper turns learning material into structured knowledge and interactive visual learning experiences inside ChatGPT.

## Architecture

- `src/mcp`: MCP server and tool registration
- `src/knowledge`: Knowledge model and validation
- `src/visualization`: View-model preparation
- `src/learning`: Future practice and progress logic
- `src/database`: Future persistence adapters
- `src/shared`: Shared utilities
- `ui`: React interface
- `skills`: Future extraction instructions
- `tests`: Automated checks

## Development

Node.js 22+ is required.

```bash
npm install
npm run check
npm run build
npm run dev
```

The local MCP endpoint is `http://localhost:3000/mcp`. Use an HTTPS deployment URL when connecting to ChatGPT.

This first stage provides a scaffold and a `visualwrapper.ping` tool. Document extraction, production database storage, and a deployed MCP connection are not implemented yet.

## Security

No API keys are required for the scaffold. Do not commit credentials or uploaded student documents. The MCP endpoint is currently unauthenticated and intended for development only; implement authentication and access control before exposing it publicly.
