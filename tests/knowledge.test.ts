import {describe,it,expect} from 'vitest';
import {knowledgeSchema} from '../src/knowledge/model.js';
import {timelineView} from '../src/visualization/index.js';
const event=(id:string,startDate:string)=>({id,title:id,kind:'event',startDate,endDate:null,dateNote:'',description:'Example',sourceIds:['s']});
const model={documentId:'demo',title:'Demo',sources:[{id:'s',page:1,excerpt:'Example'}],events:[event('b','1939'),event('a','1919')],relations:[]};
describe('knowledge model',()=>{
 it('sorts events',()=>expect(timelineView(knowledgeSchema.parse(model))[0]?.id).toBe('a'));
 it('rejects duplicate IDs',()=>expect(knowledgeSchema.safeParse({...model,events:[model.events[0],model.events[0]]}).success).toBe(false));
 it('rejects missing sources',()=>expect(knowledgeSchema.safeParse({...model,sources:[]}).success).toBe(false));
 it('rejects dangling relations',()=>expect(knowledgeSchema.safeParse({...model,relations:[{fromId:'a',toId:'missing',kind:'precedes',basis:'explicit',explanation:'Example',sourceIds:['s']}]}).success).toBe(false));
});
