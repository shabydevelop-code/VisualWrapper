import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const uri = 'ui://visualwrapper/status.html';
export function createMcpServer() {
  const server = new McpServer({ name: 'VisualWrapper', version: '0.1.0' });
  server.registerResource('VisualWrapper status', uri, { mimeType: 'text/html;profile=mcp-app' }, async () => ({
    contents: [{ uri, mimeType: 'text/html;profile=mcp-app', text: await readFile(resolve(process.cwd(), 'dist-ui/index.html'), 'utf8') }]
  }));
  server.registerTool('visualwrapper.ping', {
    description: 'Display the VisualWrapper connection test',
    annotations: { readOnlyHint: true, openWorldHint: false },
    _meta: { ui: { resourceUri: uri }, 'openai/outputTemplate': uri }
  }, async () => ({ content: [{ type: 'text', text: 'VisualWrapper MCP is running' }] }));
  return server;
}
