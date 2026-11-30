import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';

function createMcpServer() {
  const server = new McpServer({ name: 'VisualWrapper', version: '0.1.0' });
  server.registerTool('visualwrapper.ping', { description: 'Check whether the VisualWrapper MCP service is reachable' }, async () => ({ content: [{ type: 'text', text: 'VisualWrapper MCP is running' }] }));
  return server;
}

const port = Number(process.env.PORT ?? 3000);
const sessions = new Map<string, { server: McpServer; transport: StreamableHTTPServerTransport }>();
const httpServer = http.createServer(async (req, res) => {
  if (req.url === '/health' && req.method === 'GET') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ service: 'VisualWrapper', status: 'ok' }));
    return;
  }
  if (req.url !== '/mcp' || !['POST', 'GET', 'DELETE'].includes(req.method ?? '')) {
    res.writeHead(404).end('Not found');
    return;
  }
  try {
    const sessionId = req.headers['mcp-session-id'];
    if (typeof sessionId === 'string' && sessions.has(sessionId)) {
      await sessions.get(sessionId)!.transport.handleRequest(req, res);
      return;
    }
    if (req.method !== 'POST' || sessionId) {
      res.writeHead(400).end('Invalid MCP session');
      return;
    }
    const server = createMcpServer();
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: () => randomUUID(), onsessioninitialized: (id) => { sessions.set(id, { server, transport }); } });
    transport.onclose = () => { if (transport.sessionId) sessions.delete(transport.sessionId); void server.close(); };
    await server.connect(transport);
    await transport.handleRequest(req, res);
  } catch (err) {
    console.error('MCP request failed:', err);
    if (!res.headersSent) res.writeHead(500).end('Internal server error');
  }
});
httpServer.listen(port, '0.0.0.0', () => console.log(`VisualWrapper MCP listening at http://localhost:${port}/mcp`));
