import React from 'react';
import {createRoot} from 'react-dom/client';
import {knowledgeSchema,type KnowledgeModel} from '../src/knowledge/model.js';
import './style.css';
const labels={causes:'גורם ל',contributes_to:'תורם ל',precedes:'קודם ל',overlaps:'חופף ל',contains:'מכיל'};
function App(){
 const [model,setModel]=React.useState<KnowledgeModel|null>(null);
 const [error,setError]=React.useState('');
 const [selected,setSelected]=React.useState('');
 const [count,setCount]=React.useState(0);
 React.useEffect(()=>{
  function receive(result:unknown){
   if(!result||typeof result!=='object'||!('structuredContent' in result))return;
   const data=result.structuredContent;
   if(!data||typeof data!=='object'||!('model' in data))return;
   const parsed=knowledgeSchema.safeParse(data.model);
   if(!parsed.success){setError('מודל הידע שהתקבל אינו תקין');setModel(null);return;}
   setError('');setModel(parsed.data);setSelected('');
  }
  const host=window as Window & {openai?:{toolOutput?:unknown}};
  if(host.openai?.toolOutput)receive({structuredContent:host.openai.toolOutput});
  const globals=(e:Event)=>{const output=(e as CustomEvent).detail?.globals?.toolOutput;if(output)receive({structuredContent:output});};
  const message=(e:MessageEvent)=>{if(e.source!==window.parent)return; if(e.data?.method==='ui/notifications/tool-result')receive(e.data.params);if(e.data?.id==='init-vw'&&e.data?.result)window.parent.postMessage({jsonrpc:'2.0',method:'ui/notifications/initialized'},'*');};
  window.addEventListener('message',message);window.addEventListener('openai:set_globals',globals);
  if(window.parent!==window)window.parent.postMessage({jsonrpc:'2.0',id:'init-vw',method:'ui/initialize',params:{appInfo:{name:'VisualWrapper',version:'0.1.0'},appCapabilities:{},protocolVersion:'2026-01-26'}},'*');
  return()=>{window.removeEventListener('message',message);window.removeEventListener('openai:set_globals',globals);};
 },[]);
 const active=model?.events.find(e=>e.id===selected);
 const evidence=(ids:string[])=>model?.sources.filter(s=>ids.includes(s.id)).map(s=><blockquote key={s.id}>{s.page!==null&&<small>עמוד {s.page}</small>}<p>{s.excerpt}</p></blockquote>);
 return <main dir="rtl" lang="he"><h1>VisualWrapper</h1>{error?<p role="alert">{error}</p>:!model?<section><h2>סביבת למידה חזותית</h2><p>ממתין למודל ידע ממסמך לימודי.</p><button onClick={()=>setCount(n=>n+1)}>בדיקת אינטראקציה ({count})</button></section>:<>
 <h2>{model.title}</h2><p>{model.events.length} אירועים ותהליכים · {model.relations.length} קשרים</p>
 <section><h3>ציר זמן</h3><ol className="timeline">{[...model.events].sort((a,b)=>(a.startDate??'9999').localeCompare(b.startDate??'9999')).map(e=><li key={e.id}><button className="event" aria-pressed={selected===e.id} onClick={()=>setSelected(e.id)}><small>{[e.startDate,e.endDate].filter(Boolean).join(' – ')||'ללא תאריך'} {e.dateNote}</small><strong>{e.title}</strong></button></li>)}</ol>{!model.events.length&&<p>לא נמצאו אירועים.</p>}</section>
 {active&&<section aria-live="polite"><h3>{active.title}</h3><p>{active.description}</p><h4>מקורות במסמך</h4>{evidence(active.sourceIds)}</section>}
 <section><h3>קשרים בין אירועים</h3>{model.relations.map((r,i)=><details key={i}><summary><span>{model.events.find(e=>e.id===r.fromId)?.title}</span> <b className={r.kind==='causes'||r.kind==='contributes_to'?'causal':'chronological'}>{labels[r.kind]} ←</b> <span>{model.events.find(e=>e.id===r.toId)?.title}</span></summary><p>{r.basis==='explicit'?'קשר מפורש':'קשר משתמע'}: {r.explanation}</p>{evidence(r.sourceIds)}</details>)}{!model.relations.length&&<p>לא נמצאו קשרים.</p>}</section></>}</main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
