import { z } from 'zod';
const id = z.string().min(1).max(100);
const refs = z.array(id).min(1).max(30);
const date = z.string().regex(/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/).nullable();
export const sourceSchema = z.object({id, page:z.number().int().positive().nullable(), excerpt:z.string().min(1).max(3000)});
export const eventSchema = z.object({id,title:z.string().min(1).max(250),kind:z.enum(['event','process','state','system','module','actor','action','rule','screen','decision','concept']),startDate:date,endDate:date,dateNote:z.string().max(250),description:z.string().min(1).max(2000),sourceIds:refs});
export const relationSchema = z.object({fromId:id,toId:id,kind:z.enum(['causes','contributes_to','precedes','overlaps','contains','uses','performs','depends_on','transitions_to']),basis:z.enum(['explicit','inferred']),explanation:z.string().min(1).max(1000),sourceIds:refs});
export const knowledgeInputSchema = z.object({documentId:id,title:z.string().min(1).max(250),sources:z.array(sourceSchema).max(300),events:z.array(eventSchema).max(200),relations:z.array(relationSchema).max(500)});
export const knowledgeSchema = knowledgeInputSchema.superRefine((m,ctx)=>{
 const issue=(message:string)=>ctx.addIssue({code:'custom',message});
 const events=new Set(m.events.map(e=>e.id)), sources=new Set(m.sources.map(s=>s.id));
 if(events.size!==m.events.length)issue('Duplicate event ID');
 if(sources.size!==m.sources.length)issue('Duplicate source ID');
 const parents=new Map<string,string>();
 for(const r of m.relations.filter(r=>r.kind==='contains')){if(parents.has(r.toId))issue('Multiple hierarchy parents: '+r.toId);parents.set(r.toId,r.fromId);}
 for(const id of events){const seen=new Set<string>();let current:string|undefined=id;while(current!==undefined){if(seen.has(current)){issue('Hierarchy cycle: '+id);break;}seen.add(current);current=parents.get(current);}}
 const links=new Set<string>();
 for(const e of m.events){if(e.startDate&&e.endDate&&e.startDate>e.endDate)issue('Reversed dates: '+e.id);}
 for(const item of [...m.events,...m.relations])for(const ref of item.sourceIds)if(!sources.has(ref))issue('Unknown source: '+ref);
 for(const r of m.relations){if(!events.has(r.fromId)||!events.has(r.toId)||r.fromId===r.toId)issue('Invalid relation endpoints');const key=JSON.stringify([r.fromId,r.toId,r.kind]);if(links.has(key))issue('Duplicate relation');links.add(key);}
});
export type KnowledgeModel=z.infer<typeof knowledgeSchema>;
