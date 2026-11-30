import { describe, expect, it } from 'vitest';
import { knowledgeSchema } from '../src/knowledge/model.js';
import { timelineView } from '../src/visualization/index.js';

describe('knowledge model', () => {
  it('validates an empty event graph', () => {
    expect(knowledgeSchema.parse({ documentId: 'demo', events: [], relations: [] }).events).toHaveLength(0);
  });
  it('sorts dated events chronologically', () => {
    const model = knowledgeSchema.parse({ documentId: 'demo', relations: [], events: [{ id: '2', title: 'B', startDate: '1939', endDate: null, description: '', sourceIds: [] }, { id: '1', title: 'A', startDate: '1919', endDate: null, description: '', sourceIds: [] }] });
    expect(timelineView(model)[0]?.id).toBe('1');
  });
});
