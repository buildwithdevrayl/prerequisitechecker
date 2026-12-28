let USER='';try{USER=sessionStorage.getItem('prereq-user')||localStorage.getItem('prereq-remember')||''}catch(e){}
const $=id=>document.getElementById(id), KEY='prereq-subjects-by-year@'+USER;
const key=c=>String(c).toUpperCase().replace(/[\s\-]/g,'');
const split=v=>String(v||'').split(/[,;\/&+\n]|\band\b/i).map(x=>x.trim()).filter(x=>x&&!/^(none|n\/?a|-+|—)$/i.test(x));
const YEARS={first:1,second:2,third:3,fourth:4,fifth:5,'1st':1,'2nd':2,'3rd':3,'4th':4,'5th':5};
const SEMS=['','First semester','Second semester','Middle term'];
const NAMES=['No year level','1st year','2nd year','3rd year','4th year','5th year'];
function yearOf(v){
  const s=String(v??'').trim().toLowerCase();
  if(/^[1-5]$/.test(s))return +s;
  const m=s.match(/\b(first|second|third|fourth|fifth|1st|2nd|3rd|4th|5th)\s+year\b/);
  if(m)return YEARS[m[1]];
  const n=s.match(/\byear(?:\s+level)?\s*:?\s*([1-5])\b/);
  return n?+n[1]:(YEARS[s]||0);
}
const make=(c,t,p,y)=>({code:String(c).trim(),title:String(t||'').trim(),pre:split(p),year:yearOf(y)});
let subs=[], sel=null;
try{const s=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(s))subs=s}catch(e){}
if(subs.length===8&&subs.map(x=>x.code).join()==='IT 101,IT 102,MATH 101,IT 201,IT 202,IT 301,IT 302,IT 401')subs=[];
const find=c=>subs.find(s=>key(s.code)===key(c));
function chain(k,next,seen=new Set()){
  const s=find(k);
  const links=next?subs.filter(x=>x.pre.some(p=>key(p)===key(k))).map(x=>x.code):(s?s.pre:[]);
  links.forEach(c=>{if(!seen.has(key(c))){seen.add(key(c));chain(c,next,seen)}});
  return seen;
}
function levels(){
  const done=new Set(), out=[]; let left=[...subs];
  while(left.length){
    const ready=left.filter(s=>s.pre.every(p=>done.has(key(p))||!find(p)));
    if(!ready.length)break;
    out.push(ready); ready.forEach(s=>done.add(key(s.code)));
    left=left.filter(s=>!ready.includes(s));
  }
  return {out,left};
}
function el(tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e}
function pick(c){const s=find(c);if(!s)return;sel=key(c);$('code').value=s.code;$('title').value=s.title;$('pre').value=s.pre.join(', ');$('year').value=s.year||0;view='search';$('search').value=s.code;$('fyear').value=$('fsem').value='0';render();window.scrollTo?.(0,0)}
const when=s=>s&&s.year?[NAMES[s.year],SEMS[s.sem||0]].filter(Boolean).join(', '):'';
const fits=(x,y,sm)=>!!x&&(!y||x.year===y)&&(!sm||x.sem===sm);
const label=(y,sm)=>[y?NAMES[y]:'',sm?SEMS[sm]:''].filter(Boolean).join(', ');
// Passing rule: 1.00 to 3.00, or 75 and above. INC, dropped and failed marks are not passing.
function notPassed(x){
  const g=String(x?.grade??'').trim().toLowerCase();if(!g)return false;
  const n=Number(g);
  if(!Number.isNaN(n))return n<=5?!(n>=1&&n<=3):n<75;
  return /^(f|failed|fail|inc|drp|dropped|ng)$/.test(g);
}
// A subject is blocked when a prerequisite, directly or further back, is not passed
const holds=(p,seen)=>{const x=find(p);return !!x&&(notPassed(x)||blocked(x,seen))};
const isStanding=p=>/standing/i.test(p);
const APPROVAL='You need the approval of the College Dean, Secretary or Program Head to take ';
function blocked(x,seen=new Set()){
  if(!x||seen.has(key(x.code)))return false;
  seen.add(key(x.code));
  return x.pre.some(p=>holds(p,seen));
}
function paint(){
  document.querySelectorAll('.sheet tr[data-k]').forEach(tr=>{
    const x=find(tr.dataset.k);if(!x)return;
    tr.classList.toggle('fail',blocked(x));
    const cell=tr.cells[5];cell.textContent='';
    if(!x.pre.length)cell.textContent='None';
    x.pre.forEach((p,i)=>{if(i)cell.append(', ');cell.append(el('span',p,holds(p,new Set([key(x.code)]))?'badpre':''))});
    if(x.pre.some(isStanding))cell.append(el('small','Needs approval of Dean, Secretary or Program Head','need'));
  });
  const warn=$('blocked'), s=sel&&find(sel);
  if(warn){const bad=s&&blocked(s)?s.pre.filter(p=>holds(p,new Set([key(s.code)]))):[];warn.textContent=(bad.length?'You cannot take this yet. Pass these first: '+bad.join(', ')+'. ':'')}
}
function sheets(box,subjects,cls){
  const semester=(title,list)=>{
    const wrap=el('div','','scroll'), t=el('table','','sheet');t.createCaption().textContent=title;
    const head=t.createTHead().insertRow(), body=t.createTBody();
    ['Course code','Course description','Lec','Lab','Units','Pre-req.','Grade'].forEach(h=>head.append(el('th',h)));
    list.forEach(x=>{
      const k=key(x.code), tr=body.insertRow(), b=el('button',x.code,'link');
      tr.className=cls(k);tr.dataset.k=k;
      b.onclick=()=>pick(x.code);tr.insertCell().append(b);
      [x.title,x.lec,x.lab,x.units,x.pre.join(', ')||'None'].forEach((v,i)=>{const td=tr.insertCell();td.textContent=v??'';td.dataset.label=['Description','Lec','Lab','Units','Pre-req.'][i]});
      const g=el('input','','grade');g.value=x.grade||'';g.setAttribute('aria-label','Grade for '+x.code);
      g.dataset.k=k;tr.cells[0].dataset.label='Code';g.onchange=()=>{x.grade=g.value;store();document.querySelectorAll('.grade').forEach(o=>{if(o.dataset.k===k)o.value=g.value});paint()};const gc=tr.insertCell();gc.dataset.label='Grade';gc.append(g);
    });
    const total=body.insertRow(), label=total.insertCell();label.colSpan=4;label.textContent='Total units';
    total.insertCell().textContent=list.reduce((n,x)=>n+(+x.units||0),0);total.insertCell().colSpan=2;total.className='total';
    wrap.append(t);return wrap;
  };
  [1,2,3,4,5,0].forEach(y=>{
    const list=subjects.filter(x=>(x.year||0)===y);if(!list.length)return;
    box.append(el('h3',NAMES[y],'yearhead'));
    const pair=el('div','','pair');
    [1,2,3,0].forEach(n=>{const l=list.filter(x=>(x.sem||0)===n);if(l.length)pair.append(semester(SEMS[n]||'Subjects',l))});
    box.append(pair);
  });
}
function yearList(box,y,sm){
  const list=subs.filter(x=>fits(x,y,sm));
  if(!list.length){box.append(el('p','No subjects in '+label(y,sm)+'.'));return}
  sheets(box,list,()=>'');
}
let view='search';
const HEAD='prereq-heading@'+USER;
const setHead=t=>{try{localStorage.setItem(HEAD,t)}catch(e){}};
const icon=id=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(id==='search'?'M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm4.5 10.5L20 20':id==='manage'?'M12 16V4m-5 5 5-5 5 5M4 20h16':'M4 5h16v15H4zM4 10h16M8 3v4m8-4v4')+'"/></svg>';
function toggleMenu(open){$('menu').hidden=!open;$('shade').hidden=!open;$('burger').setAttribute('aria-expanded',open)}
$('burger').onclick=()=>toggleMenu($('menu').hidden);
$('shade').onclick=()=>toggleMenu(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu(false)});
const STATE='prereq-screen@'+USER;
function saveScreen(){try{localStorage.setItem(STATE,JSON.stringify({view,sel,q:$('search').value,y:$('fyear').value,s:$('fsem').value}))}catch(e){}}
const LEGEND={mine:'Your subject',pre:'Take first',next:'Opens after it',fail:'Cannot take yet'};
function legend(kinds){
  const box=el('div','','legend');box.setAttribute('aria-label','Color legend');
  box.append(el('strong','Color legend:'));
  kinds.forEach(k=>box.append(el('span',LEGEND[k],'key '+k)));
  return box;
}
function render(){
  saveScreen();
  $('reset').hidden=!$('search').value;
  const s=sel&&find(sel), pre=s?chain(sel,false):new Set(), nxt=s?chain(sel,true):new Set();
  const d=$('detail');d.textContent='';
  if(s){
    d.append(el('h3',s.code+' '+s.title),el('p',(when(s)?'You can take this in '+when(s):'No year level set')+(s.units?' ('+s.units+' units)':'')+(s.pre.length?', after completing the subjects marked yellow.':'. It has no prerequisite.'),'when'));
    const y=+$('fyear').value, sm=+$('fsem').value;
    const list=subs.filter(x=>{const k=key(x.code);return (k===sel||pre.has(k)||nxt.has(k))&&fits(x,y,sm)});
    const warn=el('p','','warn');warn.id='blocked';d.append(warn);
    if(s.pre.some(isStanding))d.append(el('p',APPROVAL+s.code+' '+s.title+'.','notice'));
    d.append(legend(['mine','pre','next','fail']));
    if(list.length)sheets(d,list,k=>k===sel?'sel':pre.has(k)?'pre':'next');
    else d.append(el('p','No connected subjects in '+label(y,sm)+'. Choose All year levels and All semesters to see the rest.'));
  }else if(+$('fyear').value||+$('fsem').value)yearList(d,+$('fyear').value,+$('fsem').value);
  else d.append(el('p',subs.length?'Search or tap a subject, or choose a year level or semester, to see prerequisites.':'No subjects yet. Open the menu, choose Upload and edit subjects, then upload your file.'));
  const m=$('map');m.textContent='';
  const menu=$('menu');menu.textContent='';
  const option=(id,text,sub)=>{const o=el('button','',(sub?'sub':'')+(view===id?' active':''));o.innerHTML=icon(id);o.append(text);o.onclick=()=>{view=id;toggleMenu(false);render()};menu.append(o)};
  option('search','Search a subject');
  menu.append(el('p','Subjects per year level'));
  [1,2,3,4,5,0].forEach(y=>{if(subs.some(x=>(x.year||0)===y))option(y,NAMES[y],true)});
  option('all','All years (full checklist)',true);
  option('manage','Upload and edit subjects');
  ['search','year','manage'].forEach(v=>$('view-'+v).hidden=v!==(typeof view==='number'||view==='all'?'year':view));
  if((view==='all'||typeof view==='number')&&subs.length)m.append(legend(['fail']));
  if((view==='all'||typeof view==='number')&&subs.some(x=>(view==='all'||x.year===view)&&x.pre.some(isStanding)))m.append(el('p',APPROVAL+'subjects that require year standing.','notice'));
  if(view==='all'&&subs.length){
    const paper=el('div','','paper');
    let head='';try{head=localStorage.getItem(HEAD)||''}catch(e){}
    head.split('\n').filter(Boolean).forEach(line=>paper.append(el('div',line,'title')));
    sheets(paper,subs,()=>'');
    paper.append(el('div','Total units for all years: '+subs.reduce((n,x)=>n+(+x.units||0),0),'title'));
    m.append(paper);
  }
  if(typeof view==='number'){
    m.append(el('p','Tap a course code to see its prerequisites.'));
    sheets(m,subs.filter(x=>(x.year||0)===view),()=>'');
  }
  const {left}=levels();
  if(left.length)m.append(el('p','Check these for circular prerequisites: '+left.map(x=>x.code).join(', ')));
  if(!subs.length)m.append(el('p','No subjects yet. Upload your file first.'));
  paint();
}
function store(){try{localStorage.setItem(KEY,JSON.stringify(subs))}catch(e){}}
function fromRows(rows){
  for(let h=0;h<rows.length;h++){
    const r=Array.from(rows[h],v=>String(v??'').toLowerCase());
    const p=r.findIndex(v=>/pre.?-?req/.test(v));
    const c=r.findIndex((v,i)=>i!==p&&/code|course no|subject|course/.test(v));
    if(p<0||c<0)continue;
    const y=r.findIndex((v,i)=>i!==p&&i!==c&&/year|level/.test(v));
    let t=r.findIndex((v,i)=>i!==p&&i!==c&&/title|desc|name/.test(v));
    if(t<0)t=r.findIndex((v,i)=>i!==p&&i!==c&&/subject/.test(v));
    let current=0;const found=[];
    rows.slice(0,h).forEach(x=>current=yearOf(x.join(' '))||current);
    rows.slice(h+1).forEach(x=>{
      const line=x.join(' ').trim(), heading=yearOf(line);
      if(heading&&x.filter(v=>String(v).trim()).length<3){current=heading;return}
      if(x[c]&&!/pre.?-?req|total/i.test(x[c]+' '+(x[p]||'')))found.push(make(x[c],x[t],x[p],(y<0?0:x[y])||current));
    });
    return found;
  }
  return [];
}
// Curriculum checklist: a table per semester, often two side by side, with "Code" and "Pre-Req" headers
function fromChecklist(items,state){
  const t=items.filter(i=>i.str.trim()).map(i=>({x:i.transform[4],y:i.transform[5],s:i.str.trim()}));
  const starts=re=>[...new Set(t.filter(i=>re.test(i.s)).map(i=>Math.round(i.x)))].sort((a,b)=>a-b).filter((x,i,a)=>!i||x-a[i-1]>40);
  const codes=starts(/^code$/i), pres=starts(/^pre.?-?req/i);
  if(!codes.length||codes.length!==pres.length)return null;
  const edges=codes.map((x,i)=>i?x-17:0), num=/^\d{1,4}[A-Z]?$/;
  const join=a=>{const lines=[];a.sort((p,q)=>q.y-p.y).forEach(i=>{const l=lines.at(-1);if(l&&l.y-i.y<3)l.a.push(i);else lines.push({y:i.y,a:[i]})});
    return lines.map(l=>l.a.sort((p,q)=>p.x-q.x).map(i=>i.s).join(' ')).join(' ').replace(/-\s+/g,'-').replace(/(\d) (rd|th|nd|st)\b/gi,'$1$2')};
  const rows=[], marks=[];
  t.forEach(i=>{
    const m=i.s.match(/^(first|second|third|fourth|fifth) year$/i);
    if(m)marks.push({y:i.y,year:yearOf(i.s)});
    if(/^middle term|^summer|^mid-?year/i.test(i.s))marks.push({y:i.y,mid:true});
  });
  edges.forEach((left,h)=>{
    const half=t.filter(i=>i.x>=left&&i.x<(edges[h+1]??1e9));
    const prefix=codes[h]+8, preX=pres[h]-13;
    const anchors=half.filter(i=>i.x<prefix&&/^[A-Z][A-Z-]{1,9}( \d+[A-Z]?)?$/.test(i.s)).map(a=>{
      const n=half.find(i=>i!==a&&Math.abs(i.y-a.y)<3&&num.test(i.s)&&i.x>a.x&&i.x<a.x+45);
      return n?{y:a.y,h,code:a.s+' '+n.s,used:[a,n],parts:[]}:/ \d/.test(a.s)?{y:a.y,h,code:a.s,used:[a],parts:[]}:null;
    }).filter(Boolean);
    const used=new Set(anchors.flatMap(a=>a.used));
    half.filter(i=>!used.has(i)).forEach(i=>{
      const a=anchors.reduce((b,c)=>!b||Math.abs(c.y-i.y)<Math.abs(b.y-i.y)?c:b,null);
      if(a&&Math.abs(a.y-i.y)<8)a.parts.push(i);
    });
    anchors.forEach(a=>{
      const titleEnd=codes[h]+135;
      a.title=join(a.parts.filter(i=>i.x<titleEnd));
      a.pre=join(a.parts.filter(i=>i.x>=preX&&i.x<preX+50&&!/^grade$/i.test(i.s)));
      const nums=a.parts.filter(i=>i.x>=titleEnd&&i.x<preX&&/^\d+$/.test(i.s)).sort((p,q)=>p.x-q.x);
      a.units=nums.length?+nums.at(-1).s:'';
      a.lec=nums.length===3?+nums[0].s:'';a.lab=nums.length===3?+nums[1].s:'';
      rows.push(a);
    });
  });
  rows.sort((a,b)=>b.y-a.y||a.h-b.h);
  const first=marks.find(m=>m.year===1);
  if(first){const lines=[];t.filter(i=>i.y>first.y+3).sort((a,b)=>b.y-a.y||a.x-b.x).forEach(i=>{const l=lines.at(-1);if(l&&l.y-i.y<3)l.s+=' '+i.s;else lines.push({y:i.y,s:i.s})});state.head=lines.map(l=>l.s).join('\n')}
  marks.sort((a,b)=>b.y-a.y);
  const out=rows.map(r=>{
    const above=marks.filter(m=>m.y>r.y), last=above.at(-1), yr=above.filter(m=>m.year).at(-1);
    if(yr)state.year=yr.year;
    let pre=r.pre, sem=r.h+1;
    if(last&&last.mid){sem=3;const st=t.find(i=>Math.abs(i.y-r.y)<14&&/year standing/i.test(i.s));if(st)pre='4th yr. Standing';if(!r.units){const u=t.find(i=>Math.abs(i.y-r.y)<6&&/^\d$/.test(i.s));if(u)r.units=+u.s}}
    pre=pre.replace(/([A-Za-z-]+) (\d+) ?& ?(\d+)/g,'$1 $2, $1 $3');
    return Object.assign(make(r.code,r.title,pre,state.year),{sem,units:r.units,lec:r.lec,lab:r.lab});
  });
  return out;
}
async function fromPDF(buf){
  let current=0;const state={year:0};
  const doc=await pdfjsLib.getDocument({data:buf,isEvalSupported:false}).promise, found=[];
  for(let n=1;n<=doc.numPages;n++){
    const items=(await (await doc.getPage(n)).getTextContent()).items, lines=[];
    const table=fromChecklist(items,state);
    if(table&&table.length){found.push(...table);continue}
    items.forEach(i=>{const y=i.transform[5];let l=lines.find(l=>Math.abs(l.y-y)<4);if(!l)lines.push(l={y,p:[]});l.p.push(i)});
    lines.sort((a,b)=>b.y-a.y).forEach(l=>{
      const text=l.p.sort((a,b)=>a.transform[4]-b.transform[4]).map(i=>i.str).join(' ').replace(/\s+/g,' ').trim();
      const codes=[...text.matchAll(/\b[A-Z]{2,8}[ -]?\d{1,4}[A-Z]?\b/g)];
      if(!codes.length||codes[0].index>6){current=yearOf(text)||current;return}
      const a=codes[0], end=codes[1]?codes[1].index:text.length;
      const title=text.slice(a.index+a[0].length,end).replace(/\bnone\b|(\s+\d+(\.\d+)?)+\s*$/gi,'').trim();
      found.push(make(a[0],title,codes.slice(1).map(m=>m[0]).join(','),current));
    });
  }
  setHead(state.head||'');
  return found;
}
async function readFile(f,keep){
  $('msg').textContent='Reading '+f.name+'…';
  try{
    const buf=await f.arrayBuffer();let list=[];setHead('');
    if(/\.pdf$/i.test(f.name))list=await fromPDF(buf);
    else{const wb=XLSX.read(buf,{type:'array'});wb.SheetNames.forEach(n=>list.push(...fromRows(XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:''}))))}
    if(!list.length)throw 0;
    const grades=new Map(subs.map(x=>[key(x.code),x.grade]));
        subs=[...new Map(list.map(s=>[key(s.code),s])).values()];
    subs.forEach(x=>{const g=grades.get(key(x.code));if(g)x.grade=g});sel=null;store();render();
    $('msg').textContent='Arranged '+subs.length+' subjects. Please compare them with your file.';
    if(keep)await saveFile(f);
  }catch(err){$('msg').textContent='No subjects could be read. Check that the file has Code, Title and Prerequisite columns and selectable text.'}
}
$('file').onchange=async e=>{const f=e.target.files[0];if(f)await readFile(f,true);e.target.value=''};
// uploaded files are kept in this browser (IndexedDB) until the user deletes them
function files(mode,run){
  return new Promise((ok,no)=>{
    const open=indexedDB.open('prereq-files@'+USER,1);
    open.onupgradeneeded=()=>open.result.createObjectStore('files',{keyPath:'name'});
    open.onerror=()=>no(open.error);
    open.onsuccess=()=>{const tx=open.result.transaction('files',mode), r=run(tx.objectStore('files'));
      tx.oncomplete=()=>{open.result.close();ok(r.result)};tx.onerror=tx.onabort=()=>no(tx.error)};
  });
}
async function saveFile(f){
  try{await files('readwrite',st=>st.put({name:f.name,date:Date.now(),data:f}));$('msg').textContent+=' The file is saved.';await showFiles()}
  catch(e){$('msg').textContent+=' The file itself could not be saved, so keep your copy.'}
}
async function showFiles(){
  const box=$('saved');let list;
  try{list=await files('readonly',st=>st.getAll())}catch(e){box.textContent='This browser cannot save files.';return}
  box.textContent='';
  if(!list.length)box.append(el('p','No saved files yet.'));
  list.sort((a,b)=>b.date-a.date).forEach(x=>{
    const row=el('div','','row'), use=el('button','Use this file'), del=el('button','Delete');
    use.onclick=()=>readFile(new File([x.data],x.name),false);
    del.onclick=()=>confirmTap(del,async()=>{await files('readwrite',st=>st.delete(x.name));showFiles()});
    row.append(el('span',x.name+' (saved '+new Date(x.date).toLocaleDateString()+')'),use,del);box.append(row);
  });
}
showFiles();
navigator.storage?.persist?.();
function search(){
  const q=$('search').value.trim().toLowerCase();
  if(!q){sel=null;return render()}
  const s=find(q)||matches(q)[0];
  const next=s?key(s.code):null;
  if(next&&next===sel){saveScreen();return}
  sel=next;render();
  if(!s)$('detail').textContent='No subject matches that search.';
}
// wait for a short pause in typing, so the phone keyboard stays responsive
let typing;
// suggestions from the first letter: code first, then subject name, then any word in the name
function matches(q){
  const k=key(q), t=q.toLowerCase();
  const rank=x=>{const name=x.title.toLowerCase();return key(x.code).startsWith(k)?1:name.startsWith(t)?2:name.split(/[^a-z0-9]+/).some(w=>w.startsWith(t))?3:0};
  return subs.map(x=>[rank(x),x]).filter(m=>m[0]).sort((a,b)=>a[0]-b[0]).slice(0,8).map(m=>m[1]);
}
function suggest(){
  const q=$('search').value.trim(), box=$('suggest');box.textContent='';
  (q?matches(q):[]).forEach(x=>{const b=el('button','','');b.type='button';b.append(el('b',x.code));b.append(el('span',x.title));b.onclick=()=>choose(x);box.append(b)});
  box.hidden=!box.children.length;
}
function choose(x){clearTimeout(typing);$('search').value=x.code;$('suggest').hidden=true;sel=key(x.code);render();$('search').blur()}
$('search').onfocus=suggest;
$('search').onblur=()=>setTimeout(()=>{if(document.activeElement!==$('search'))$('suggest').hidden=true},200);
$('suggest').onmousedown=e=>e.preventDefault();
$('search').oninput=()=>{suggest();$('reset').hidden=!$('search').value;clearTimeout(typing);typing=setTimeout(search,350)};
$('search').onkeydown=e=>{
  if(e.key==='Escape')$('suggest').hidden=true;
  if(e.key==='Enter'){const first=matches($('search').value.trim())[0];if(first)choose(first)}
};
$('reset').onclick=()=>{clearTimeout(typing);$('suggest').hidden=true;$('search').value='';sel=null;render();$('search').focus()};
$('fyear').onchange=$('fsem').onchange=render;
$('save').onclick=()=>{const c=$('code').value.trim();if(!c){$('msg').textContent='Enter a subject code first.';return}
  const s=make(c,$('title').value,$('pre').value,$('year').value),i=subs.findIndex(x=>key(x.code)===key(c));
  if(i<0)subs=[...subs,s];else subs[i]={...subs[i],...s};sel=key(c);store();render();$('msg').textContent='Saved '+c+'.'};
let armed=null;
function confirmTap(b,fn){if(armed===b){armed=null;b.textContent=b.dataset.t;fn()}else{armed=b;b.dataset.t=b.textContent;b.textContent='Tap again to confirm';setTimeout(()=>{if(armed===b){armed=null;b.textContent=b.dataset.t}},3000)}}
$('del').onclick=e=>confirmTap(e.target,()=>{const k=key($('code').value);subs=subs.filter(x=>key(x.code)!==k);sel=null;store();render()});
$('clear').onclick=e=>confirmTap(e.target,()=>{subs=[];setHead('');sel=null;store();render()});
try{const p=JSON.parse(localStorage.getItem(STATE));if(p){view=p.view;sel=p.sel;$('search').value=p.q||'';$('fyear').value=p.y||'0';$('fsem').value=p.s||'0'}}catch(e){}
render();

// sign in: accounts live in this browser only and keep each user's data apart
document.body.classList.toggle('locked',!USER);
document.getElementById('who').textContent=USER;
document.getElementById('signout').onclick=()=>{sessionStorage.removeItem('prereq-user');localStorage.removeItem('prereq-remember');location.reload()};
async function hash(t){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(b)].map(n=>n.toString(16).padStart(2,'0')).join('')}
async function signIn(create){
  const id=$('uid').value.trim().toUpperCase(), pin=$('pin').value, note=$('loginmsg');
  if(!id||pin.length<4){note.textContent='Enter your username and a password of at least 4 characters.';return}
  if(create&&pin!==$('pin2').value){note.textContent='The two passwords do not match.';return}
  try{
    const users=JSON.parse(localStorage.getItem('prereq-users')||'{}'), code=await hash(id+':'+pin);
    if(create){
      if(Object.hasOwn(users,id)){note.textContent='That username is taken. Choose another one.';return}
      users[id]=code;localStorage.setItem('prereq-users',JSON.stringify(users));
    }else if(!Object.hasOwn(users,id)||users[id]!==code){note.textContent='Wrong username or password. New here? Choose Create account.';return}
    sessionStorage.setItem('prereq-user',id);
    localStorage.setItem('prereq-last',id);
    if($('remember').checked)localStorage.setItem('prereq-remember',id);else localStorage.removeItem('prereq-remember');location.reload();
  }catch(e){note.textContent='This browser is blocking saved data, so sign in is not available.'}
}
let creating=false;
function mode(create){
  creating=create;
  $('login-title').textContent=create?'Create account':'Sign in';
  $('pin').placeholder=create?'Create password':'Password';
  $('pin').autocomplete=create?'new-password':'current-password';
  $('pin2').hidden=!create;
  $('login-go').textContent=create?'Create account':'Sign in';
  $('login-switch').textContent=create?'I already have an account':'Create account';
  $('pin').value=$('pin2').value=$('loginmsg').textContent='';
}
$('login-go').onclick=()=>signIn(creating);
$('login-switch').onclick=()=>mode(!creating);
$('pin').onkeydown=$('pin2').onkeydown=e=>{if(e.key==='Enter')signIn(creating)};
$('showpass').onchange=()=>{$('pin').type=$('pin2').type=$('showpass').checked?'text':'password'};
try{$('uid').value=localStorage.getItem('prereq-last')||''}catch(e){}