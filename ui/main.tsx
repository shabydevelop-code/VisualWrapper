import React from 'react';
import {createRoot} from 'react-dom/client';
import {knowledgeSchema,type KnowledgeModel} from '../src/knowledge/model.js';
import './style.css';
import {UI_VERSION} from '../src/ui-version.js';
const labels={causes:'גורם ל',contributes_to:'תורם ל',precedes:'קודם ל',overlaps:'חופף ל',contains:'מכיל',uses:'משתמש ב',performs:'מבצע',depends_on:'תלוי ב',transitions_to:'עובר אל'};
type View='timeline'|'graph'|'process'|'overview'|'system';
function recommended(m:KnowledgeModel):View{
 if(m.events.some(e=>e.kind==='system'||e.kind==='module'))return 'system';
 if(m.events.length&&m.events.filter(e=>e.startDate).length/m.events.length>=0.5)return 'timeline';
 if(m.relations.some(r=>r.kind==='causes'||r.kind==='precedes'))return 'process';
 return m.relations.length?'graph':'overview';
}
function Graph({model,selected,onSelect,process}:{model:KnowledgeModel;selected:string;onSelect:(id:string)=>void;process:boolean}){
 const links=model.relations.filter(r=>!process||['causes','contributes_to','precedes'].includes(r.kind));
 const nodes=process?model.events.filter(e=>links.some(r=>r.fromId===e.id||r.toId===e.id)):model.events;
 const [zoom,setZoom]=React.useState(1);
 // Kahn layering: cycles remain visible in a separate layer, never discarded.
 const ids=nodes.map(e=>e.id);
 const outgoing=new Map(ids.map(id=>[id,links.filter(r=>r.fromId===id&&r.kind!=='overlaps').map(r=>r.toId)]));
 const degree=new Map(ids.map(id=>[id,links.filter(r=>r.toId===id&&r.kind!=='overlaps').length]));
 const ranks=new Map(ids.map(id=>[id,0]));
 const queue=ids.filter(id=>degree.get(id)===0);
 const visited=new Set<string>();
 for(let i=0;i<queue.length;i++){const id=queue[i];visited.add(id);for(const to of outgoing.get(id)??[]){ranks.set(to,Math.max(ranks.get(to)??0,(ranks.get(id)??0)+1));degree.set(to,(degree.get(to)??0)-1);if(degree.get(to)===0)queue.push(to);}}
 const cycleRank=Math.max(0,...ranks.values())+1;
 for(const id of ids)if(!visited.has(id))ranks.set(id,cycleRank);
 const layers=new Map<number,string[]>();
 for(const id of ids){const rank=ranks.get(id)??0;layers.set(rank,[...(layers.get(rank)??[]),id]);}
 const w=Math.max(240,...Array.from(layers.values(),l=>l.length*220)),h=Math.max(110,(Math.max(0,...layers.keys())+1)*130);
 const positions=new Map<string,{x:number;y:number}>();
 for(const [rank,layer] of layers)layer.forEach((id,i)=>positions.set(id,{x:w/2+(layer.length-1)*110-i*220,y:55+rank*130}));
 return <><p>{process?'מסלולי קשר סיבתי וכרונולוגי; אינם בהכרח רצף יחיד.':'מפת קשרים: בחר אירוע להצגת מקור.'}</p>{!nodes.length?<p>אין קשרים מתאימים לתצוגה.</p>:<div><div role="group" aria-label="גודל תרשים" style={{display:"flex",gap:8,marginBottom:8}}><button aria-label="הגדלה" onClick={()=>setZoom(z=>Math.min(2.5,z+.25))}>+</button><button aria-label="הקטנה" onClick={()=>setZoom(z=>Math.max(.5,z-.25))}>−</button><button onClick={()=>setZoom(1)}>איפוס</button></div><div style={{overflow:'auto',maxHeight:650}}><svg role="group" aria-label="מפת אירועים וקשרים" viewBox={`0 0 ${w} ${h}`} style={{width:w*zoom,height:h*zoom,maxWidth:'none'}}><defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="#64748b"/></marker></defs>{links.map((r,i)=>{const a=positions.get(r.fromId),b=positions.get(r.toId);if(!a||!b)return null;const dx=b.x-a.x,dy=b.y-a.y,t=1/Math.max(Math.abs(dx)/86,Math.abs(dy)/26);return <line key={i} x1={a.x+dx*t} y1={a.y+dy*t} x2={b.x-dx*t} y2={b.y-dy*t} stroke={r.kind==='causes'||r.kind==='contributes_to'?'#9a3412':'#64748b'} opacity={selected&&selected!==r.fromId&&selected!==r.toId?0.25:1} strokeWidth={selected===r.fromId||selected===r.toId?4:2} strokeDasharray={r.basis==='inferred'?'5 4':undefined} markerEnd={r.kind==='overlaps'?undefined:'url(#arrow)'}><title>{labels[r.kind]}: {r.explanation}</title></line>})}{nodes.map(e=>{const p=positions.get(e.id)!;return <g key={e.id} role="button" tabIndex={0} aria-label={e.title} aria-pressed={selected===e.id} onClick={()=>onSelect(e.id)} onKeyDown={k=>{if(k.key==='Enter'||k.key===' '){k.preventDefault();onSelect(e.id)}}} style={{cursor:'pointer'}}><rect x={p.x-86} y={p.y-26} width="172" height="52" rx="8" fill={selected===e.id?'#dbeafe':'#fff'} stroke="#64748b"/><foreignObject x={p.x-80} y={p.y-22} width="160" height="44"><div style={{fontSize:12,textAlign:'center',lineHeight:'14px',overflowWrap:'anywhere'}}>{e.title}</div></foreignObject></g>})}</svg></div></div>}<p><small>קו מקווקו: קשר משתמע · כתום: קשר סיבתי או תורם</small></p></>;
}
function Timeline({model,selected,onSelect}:{model:KnowledgeModel;selected:string;onSelect:(id:string)=>void}){
 const [zoom,setZoom]=React.useState(1);
 const date=(s:string)=>{const [y,m=1,d=1]=s.split('-').map(Number);return y+(m-1)/12+(d-1)/366;};
 const dated=model.events.filter(e=>e.startDate!==null).sort((a,b)=>date(a.startDate!)-date(b.startDate!));
 const undated=model.events.filter(e=>e.startDate===null);
 const min=Math.floor(Math.min(...dated.map(e=>date(e.startDate!))));
 const max=Math.max(min+1,Math.ceil(Math.max(...dated.map(e=>date(e.endDate??e.startDate!)))));
 const span=max-min;
 const step=Math.max(1,Math.ceil(span/8));
 const ticks=dated.length?Array.from({length:Math.floor(span/step)+1},(_,i)=>min+i*step):[];
 const pos=(s:string)=>100*(date(s)-min)/span;
 return <><div style={{display:'flex',gap:8}}><button aria-label="הגדלה" onClick={()=>setZoom(z=>Math.min(3,z+.25))}>+</button><button aria-label="הקטנה" onClick={()=>setZoom(z=>Math.max(.75,z-.25))}>−</button><button onClick={()=>setZoom(1)}>איפוס</button></div>
 {dated.length>0&&<div style={{overflowX:'auto',padding:'12px 0'}}><div style={{minWidth:Math.round(620*zoom),padding:'0 18px'}}><div style={{position:'relative',height:36,borderBottom:'2px solid #64748b'}}>{ticks.map(t=><span key={t} style={{position:'absolute',insetInlineStart:(100*(t-min)/span)+'%',transform:'translateX(50%)',fontSize:12}}>{t}</span>)}</div>{dated.map(e=>{const left=pos(e.startDate!),width=e.endDate?Math.max(0,pos(e.endDate)-left):0;return <div key={e.id} style={{position:'relative',minHeight:72,borderBottom:'1px solid #e2e8f0',paddingTop:8}}><div style={{position:'absolute',top:12,insetInlineStart:left+'%',width:width?width+'%':12,height:12,borderRadius:6,background:selected===e.id?'#1d4ed8':e.kind==='process'?'#0f766e':'#64748b',outline:e.dateNote?'2px dashed #64748b':undefined}}/><button aria-pressed={selected===e.id} onClick={()=>onSelect(e.id)} style={{marginTop:26,marginInlineStart:'clamp(0px, '+left+'%, calc(100% - 210px))',maxWidth:210,textAlign:'start',padding:6}}><strong>{e.title}</strong><br/><small>{e.startDate}{e.endDate?' – '+e.endDate:''} {e.dateNote}</small></button></div>})}</div></div>}
 <p><small>נקודה: אירוע · פס: תקופה · מסגרת מקווקוות: קיימת הערת תאריך. תאריכים חלקיים ממוקמים בתחילת התקופה הידועה לצורך המחשה בלבד.</small></p>
 {undated.length>0&&<div><h4>אירועים ללא תאריך התחלה ידוע</h4>{undated.map(e=><p key={e.id}><button className="event" aria-pressed={selected===e.id} onClick={()=>onSelect(e.id)}>{e.title}<small>{e.dateNote}</small></button></p>)}</div>}{!model.events.length&&<p>לא נמצאו אירועים.</p>}</>;
}
function SystemMap({model,selected,onSelect}:{model:KnowledgeModel;selected:string;onSelect:(id:string)=>void}){
 const [scope,setScope]=React.useState('');
 const parents=new Map(model.relations.filter(r=>r.kind==='contains').map(r=>[r.toId,r.fromId]));
 const children=model.events.filter(e=>(parents.get(e.id)??'')===scope);
 const current=model.events.find(e=>e.id===scope);
 const kinds:Record<string,string>={system:'מערכת',module:'מודול',actor:'משתמש',action:'פעולה',rule:'כלל עסקי',screen:'מסך',decision:'החלטה',concept:'מושג',event:'אירוע',process:'תהליך',state:'מצב'};
 const trail=[];let cursor=current;while(cursor){trail.unshift(cursor);cursor=model.events.find(e=>e.id===parents.get(cursor!.id));}
 return <section><h3>מפת מערכת</h3><nav aria-label="נתיב ניווט" style={{display:'flex',flexWrap:'wrap',gap:8}}><button onClick={()=>setScope('')}>כל המערכת</button>{trail.map(e=><button key={e.id} onClick={()=>setScope(e.id)}>{e.title}</button>)}</nav>{current&&<p>{current.description}</p>}<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:12,marginTop:12}}>{children.map(e=>{const count=model.relations.filter(r=>r.kind==='contains'&&r.fromId===e.id).length;return <article key={e.id} style={{border:'1px solid #94a3b8',borderRadius:10,padding:12}}><small>{kinds[e.kind]}</small><h4>{e.title}</h4><p>{e.description}</p><button aria-pressed={selected===e.id} onClick={()=>onSelect(e.id)}>פרטים וקשרים</button>{count>0&&<button onClick={()=>{setScope(e.id);onSelect(e.id)}}>כניסה · {count} רכיבים</button>}</article>})}</div>{!children.length&&<p>אין רכיבי משנה.</p>}{selected&&<div><h4>קשרים לרכיב הנבחר</h4>{model.relations.filter(r=>r.fromId===selected||r.toId===selected).map((r,i)=>{const other=model.events.find(e=>e.id===(r.fromId===selected?r.toId:r.fromId));return <p key={i}>{labels[r.kind]}: <button onClick={()=>onSelect(other!.id)}>{other?.title}</button> — {r.explanation}</p>})}</div>}</section>;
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
  if(window.parent!==window)window.parent.postMessage({jsonrpc:'2.0',id:'init-vw',method:'ui/initialize',params:{appInfo:{name:'VisualWrapper',version:UI_VERSION},appCapabilities:{},protocolVersion:'2026-01-26'}},'*');
  return()=>{window.removeEventListener('message',message);window.removeEventListener('openai:set_globals',globals);};
 },[]);
 const active=model?.events.find(e=>e.id===selected);
 const evidence=(ids:string[])=>model?.sources.filter(s=>ids.includes(s.id)).map(s=><blockquote key={s.id}>{s.page!==null&&<small>עמוד {s.page}</small>}<p>{s.excerpt}</p></blockquote>);
 return <main dir="rtl" lang="he"><h1>VisualWrapper <small>{UI_VERSION}</small></h1>{error?<p role="alert">{error}</p>:!model?<section><h2>סביבת למידה חזותית</h2><p>ממתין למודל ידע ממסמך לימודי.</p><button onClick={()=>setCount(n=>n+1)}>בדיקת אינטראקציה ({count})</button></section>:<>
 <h2>{model.title}</h2><p>{model.events.length} רכיבי ידע · {model.relations.length} קשרים</p>
 <nav aria-label="סוג תצוגה" style={{display:'flex',flexWrap:'wrap',gap:8}}>{([['system','מפת מערכת'],['timeline','ציר זמן'],['graph','מפת קשרים'],['process','תהליכים'],['overview','סקירה']] as const).map(([v,label])=><button key={v} aria-pressed={view===v} onClick={()=>setView(v)}>{label}{recommended(model)===v?' · מומלץ':''}</button>)}</nav>
 {view==='system'&&<SystemMap key={model.documentId} model={model} selected={selected} onSelect={setSelected}/>}
 {view==='timeline'&&<section><h3>ציר זמן</h3><Timeline model={model} selected={selected} onSelect={setSelected}/></section>}
 {(view==='graph'||view==='process')&&<section><h3>{view==='graph'?'מפת קשרים':'תהליכים'}</h3><Graph model={model} selected={selected} onSelect={setSelected} process={view==='process'}/></section>}
 {view==='overview'&&<section><h3>סקירת ידע</h3>{model.events.map(e=><p key={e.id}><button aria-pressed={selected===e.id} onClick={()=>setSelected(e.id)}>{e.title}</button></p>)}</section>}
 {active&&<section aria-live="polite"><h3>{active.title}</h3><p>{active.description}</p><h4>מקורות והנחות</h4>{evidence(active.sourceIds)}</section>}
 <section><h3>קשרים בין רכיבים</h3>{model.relations.map((r,i)=><details key={i}><summary><span>{model.events.find(e=>e.id===r.fromId)?.title}</span> <b className={r.kind==='causes'||r.kind==='contributes_to'?'causal':'chronological'}>{labels[r.kind]} ←</b> <span>{model.events.find(e=>e.id===r.toId)?.title}</span></summary><p>{r.basis==='explicit'?'קשר מפורש':'קשר משתמע'}: {r.explanation}</p>{evidence(r.sourceIds)}</details>)}{!model.relations.length&&<p>לא נמצאו קשרים.</p>}</section></>}</main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
