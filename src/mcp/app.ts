import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { knowledgeInputSchema, knowledgeSchema } from '../knowledge/model.js';
import { timelineView } from '../visualization/index.js';

import { UI_VERSION } from '../ui-version.js';
const uri = `ui://visualwrapper/knowledge-v${UI_VERSION}.html`;
export function createMcpServer() {
  const server = new McpServer({ name: 'VisualWrapper', version: UI_VERSION });
  server.registerResource('VisualWrapper status', uri, { mimeType: 'text/html;profile=mcp-app' }, async () => ({
    contents: [{ uri, mimeType: 'text/html;profile=mcp-app', text: await readFile(resolve(process.cwd(), 'dist-ui/index.html'), 'utf8') }]
  }));
  server.registerTool('visualwrapper.ping', {
    description: 'Display the VisualWrapper connection test',
    annotations: { readOnlyHint: true, openWorldHint: false },
    _meta: { ui: { resourceUri: uri }, 'openai/outputTemplate': uri }
  }, async () => ({ content: [{ type: 'text', text: 'VisualWrapper MCP is running' }] }));
  server.registerTool('visualwrapper.analyze_document', {
    description: 'Extract a knowledge model from learning material or functional system requirements in the conversation, then submit it here. For system design use system, module, actor, action, rule, screen, decision and process nodes with contains relations for hierarchy. Clearly label proposed requirements and assumptions in source excerpts; do not present them as existing facts. Use null for unknown dates or pages; distinguish explicit from inferred relations; never invent excerpts. This tool validates the submitted model, not the original document.',
    inputSchema: knowledgeInputSchema.shape,
    annotations: { readOnlyHint: true, openWorldHint: false },
    _meta: { ui: { resourceUri: uri }, 'openai/outputTemplate': uri }
  }, async (input) => {
    const parsed = knowledgeSchema.safeParse(input);
    if (!parsed.success) return { isError: true, content: [{ type: 'text', text: JSON.stringify(parsed.error.issues) }] };
    const model = { ...parsed.data, events: timelineView(parsed.data) };
    return { content: [{ type: 'text', text: JSON.stringify(model) }], structuredContent: { model } };
  });
  return server;
}
