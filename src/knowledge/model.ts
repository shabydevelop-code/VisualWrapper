import { z } from 'zod';

export const eventSchema = z.object({ id: z.string().min(1), title: z.string().min(1), startDate: z.string().nullable(), endDate: z.string().nullable(), description: z.string(), sourceIds: z.array(z.string()) });
export const relationSchema = z.object({ fromId: z.string(), toId: z.string(), kind: z.enum(['causes','contributes_to','precedes','overlaps','contains']), sourceIds: z.array(z.string()) });
export const knowledgeSchema = z.object({ documentId: z.string(), events: z.array(eventSchema), relations: z.array(relationSchema) });
export type KnowledgeModel = z.infer<typeof knowledgeSchema>;
