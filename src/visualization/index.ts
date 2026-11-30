import type { KnowledgeModel } from '../knowledge/model.js';

export function timelineView(model: KnowledgeModel) {
  return [...model.events].sort((a, b) => (a.startDate ?? '').localeCompare(b.startDate ?? ''));
}
