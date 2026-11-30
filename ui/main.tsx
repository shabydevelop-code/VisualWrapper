import React from 'react';
import {createRoot} from 'react-dom/client';
import {knowledgeSchema,type KnowledgeModel} from '../src/knowledge/model.js';
import './style.css';
const labels={causes:'גורם ל',contributes_to:'תורם ל',precedes:'קודם ל',overlaps:'חופף ל',contains:'מכיל'};
type View='timeline'|'graph'|'process'|'overview';
function recommended(m:KnowledgeModel):View{
 if(m.events.length&&m.events.filter(e=>e.startDate).length/m.events.length>=0.5)return 'timeline';
 if(m.relations.some(r=>r.kind==='causes'||r.kind==='precedes'))return 'process';
 return m.relations.length?'graph':'overview';
}
function Graph({model,selected,onSelect,process}:{model:KnowledgeModel;selected:string;onSelect:(id:string)=>void;process:boolean}){
 const links=model.relations.filter(r=>!process||['causes','contributes_to','precedes'].includes(r.kind));
 const nodes=process?model.events.filter(e=>links.some(r=>r.fromId===e.id||r.toId===e.id)):model.events;
 const cols=Math.max(1,Math.ceil(Math.sqrt(nodes.length)));
 const w=cols*200,h=Math.max(1,Math.ceil(nodes.length/cols))*110;
 const positions=new Map(nodes.map((e,i)=>[e.id,{x:w-100-(i%cols)*200,y:55+Math.floor(i/cols)*110}]));
 return <><p>{process?'מסלולי קשר סיבתי וכרונולוגי; אינם בהכרח רצף יחיד.':'מפת קשרים: בחר אירוע להצגת מקור.'}</p>{!nodes.length?<p>אין קשרים מתאימים לתצוגה.</p>:<div style={{overflow:'auto'}}><svg role="group" aria-label="מפת אירועים וקשרים" viewBox={`0 0 ${w} ${h}`} style={{width:'100%',minWidth:Math.min(w,640)}}><defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="#64748b"/></marker></defs>{links.map((r,i)=>{const a=positions.get(r.fromId),b=positions.get(r.toId);if(!a||!b)return null;const dx=b.x-a.x,dy=b.y-a.y,t=1/Math.max(Math.abs(dx)/86,Math.abs(dy)/26);return <line key={i} x1={a.x+dx*t} y1={a.y+dy*t} x2={b.x-dx*t} y2={b.y-dy*t} stroke={r.kind==='causes'||r.kind==='contributes_to'?'#9a3412':'#64748b'} strokeWidth="2" strokeDasharray={r.basis==='inferred'?'5 4':undefined} markerEnd={r.kind==='overlaps'?undefined:'url(#arrow)'}><title>{labels[r.kind]}: {r.explanation}</title></line>})}{nodes.map(e=>{const p=positions.get(e.id)!;return <g key={e.id} role="button" tabIndex={0} aria-label={e.title} aria-pressed={selected===e.id} onClick={()=>onSelect(e.id)} onKeyDown={k=>{if(k.key==='Enter'||k.key===' '){k.preventDefault();onSelect(e.id)}}} style={{cursor:'pointer'}}><rect x={p.x-86} y={p.y-26} width="172" height="52" rx="8" fill={selected===e.id?'#dbeafe':'#fff'} stroke="#64748b"/><foreignObject x={p.x-80} y={p.y-22} width="160" height="44"><div style={{fontSize:12,textAlign:'center',lineHeight:'14px',overflowWrap:'anywhere'}}>{e.title}</div></foreignObject></g>})}</svg></div>}<p><small>קו מקווקו: קשר משתמע · כתום: קשר סיבתי או תורם</small></p></>;
}
function App(){
 const [model,setModel]=React.useState<KnowledgeModel|null>(null);
 const [view,setView]=React.useState<View>('overview');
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
   setError('');setModel(parsed.data);setView(recommended(parsed.data));setSelected('');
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
 <nav aria-label="סוג תצוגה" style={{display:'flex',flexWrap:'wrap',gap:8}}>{([['timeline','ציר זמן'],['graph','מפת קשרים'],['process','תהליכים'],['overview','סקירה']] as const).map(([v,label])=><button key={v} aria-pressed={view===v} onClick={()=>setView(v)}>{label}{recommended(model)===v?' · מומלץ':''}</button>)}</nav>
 {view==='timeline'&&<section><h3>ציר זמן</h3><ol className="timeline">{[...model.events].sort((a,b)=>(a.startDate??'9999').localeCompare(b.startDate??'9999')).map(e=><li key={e.id}><button className="event" aria-pressed={selected===e.id} onClick={()=>setSelected(e.id)}><small>{[e.startDate,e.endDate].filter(Boolean).join(' – ')||'ללא תאריך'} {e.dateNote}</small><strong>{e.title}</strong></button></li>)}</ol>{!model.events.length&&<p>לא נמצאו אירועים.</p>}</section>}
 {(view==='graph'||view==='process')&&<section><h3>{view==='graph'?'מפת קשרים':'תהליכים'}</h3><Graph model={model} selected={selected} onSelect={setSelected} process={view==='process'}/></section>}
 {view==='overview'&&<section><h3>סקירת ידע</h3>{model.events.map(e=><p key={e.id}><button aria-pressed={selected===e.id} onClick={()=>setSelected(e.id)}>{e.title}</button></p>)}</section>}
 {active&&<section aria-live="polite"><h3>{active.title}</h3><p>{active.description}</p><h4>מקורות במסמך</h4>{evidence(active.sourceIds)}</section>}
 <section><h3>קשרים בין אירועים</h3>{model.relations.map((r,i)=><details key={i}><summary><span>{model.events.find(e=>e.id===r.fromId)?.title}</span> <b className={r.kind==='causes'||r.kind==='contributes_to'?'causal':'chronological'}>{labels[r.kind]} ←</b> <span>{model.events.find(e=>e.id===r.toId)?.title}</span></summary><p>{r.basis==='explicit'?'קשר מפורש':'קשר משתמע'}: {r.explanation}</p>{evidence(r.sourceIds)}</details>)}{!model.relations.length&&<p>לא נמצאו קשרים.</p>}</section></>}</main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
