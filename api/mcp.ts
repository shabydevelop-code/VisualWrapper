import type { IncomingMessage, ServerResponse } from 'node:http';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { createMcpServer } from '../src/mcp/app.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); res.writeHead(405).end(); return; }
  const server = createMcpServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  res.on('close', () => { void server.close(); });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, (req as IncomingMessage & { body?: unknown }).body);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(500).end('MCP request failed');
  }
}
