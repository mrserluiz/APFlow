// Ficha de evolução: interface independente; persistência fornecida pela aplicação.
const legacyPainRegions=[
 ['cabeca','Cabeça','M93 5 Q120 0 147 5 L148 67 Q120 89 92 67 Z','both'],
 ['pescoco','Pescoço','M105 77 L135 77 L140 99 L100 99 Z','both'],
 ['ombro-d','Ombro direito','M99 96 L75 99 L55 121 L61 147 L89 133 Z','both'],
 ['ombro-e','Ombro esquerdo','M141 96 L165 99 L185 121 L179 147 L151 133 Z','both'],
 ['braco-d','Braço direito','M57 146 L83 139 L73 201 L48 208 Z','both'],
 ['braco-e','Braço esquerdo','M183 146 L157 139 L167 201 L192 208 Z','both'],
 ['antebraco-d','Antebraço direito','M47 212 L71 205 L58 263 L36 270 Z','both'],
 ['antebraco-e','Antebraço esquerdo','M193 212 L169 205 L182 263 L204 270 Z','both'],
 ['mao-d','Mão direita','M35 273 L57 269 L54 302 L33 313 L24 303 Z','both'],
 ['mao-e','Mão esquerda','M205 273 L183 269 L186 302 L207 313 L216 303 Z','both'],
 ['torax-d','Tórax direito','M94 101 L117 101 L117 163 L83 155 Z','front'],
 ['torax-e','Tórax esquerdo','M146 101 L123 101 L123 163 L157 155 Z','front'],
 ['abdome','Abdome','M84 162 L156 162 L149 226 L91 226 Z','front'],
 ['pelve','Pelve / quadril anterior','M91 232 L149 232 L160 266 L120 295 L80 266 Z','front'],
 ['dorsal-d','Costas à direita','M94 101 L117 101 L117 177 L84 177 Z','back'],
 ['dorsal-e','Costas à esquerda','M146 101 L123 101 L123 177 L156 177 Z','back'],
 ['lombar','Região lombar','M85 183 L155 183 L149 226 L91 226 Z','back'],
 ['gluteo-d','Glúteo direito','M91 232 L117 232 L117 291 L80 266 Z','back'],
 ['gluteo-e','Glúteo esquerdo','M149 232 L123 232 L123 291 L160 266 Z','back'],
 ['coxa-d','Coxa direita','M80 276 L115 302 L111 362 L77 362 L70 310 Z','both'],
 ['coxa-e','Coxa esquerda','M160 276 L125 302 L129 362 L163 362 L170 310 Z','both'],
 ['joelho-d','Joelho direito','M77 368 L111 368 L109 396 L78 396 Z','both'],
 ['joelho-e','Joelho esquerdo','M163 368 L129 368 L131 396 L162 396 Z','both'],
 ['perna-d','Perna direita','M78 402 L109 402 L102 468 L83 468 Z','front'],
 ['perna-e','Perna esquerda','M162 402 L131 402 L138 468 L157 468 Z','front'],
 ['panturrilha-d','Panturrilha direita','M78 402 L109 402 L102 468 L83 468 Z','back'],
 ['panturrilha-e','Panturrilha esquerda','M162 402 L131 402 L138 468 L157 468 Z','back'],
 ['pe-d','Tornozelo / pé direito','M83 474 L102 474 L105 519 L70 519 L70 488 Z','both'],
 ['pe-e','Tornozelo / pé esquerdo','M157 474 L138 474 L135 519 L170 519 L170 488 Z','both']
];
// Coordinates share the atlas viewport, so highlighted pixels never shift relative to the body.
const regionContours={
 cabeca:'M113 0 H187 V82 H113 Z',pescoco:'M124 78 H176 L185 108 H115 Z',
 'ombro-d':'M112 95 Q82 92 67 119 L67 153 Q82 157 96 139 L105 114 Z',
 'ombro-e':'M188 95 Q218 92 233 119 L233 153 Q218 157 204 139 L195 114 Z',
 'braco-d':'M67 144 Q81 142 96 151 L87 183 L76 209 L58 207 L58 182 Z',
 'braco-e':'M233 144 Q219 142 204 151 L213 183 L224 209 L242 207 L242 182 Z',
 'antebraco-d':'M58 204 L78 210 L64 244 L57 266 L38 261 L45 232 Z',
 'antebraco-e':'M242 204 L222 210 L236 244 L243 266 L262 261 L255 232 Z',
 'mao-d':'M38 261 L57 266 L65 299 L52 325 H14 V286 Z',
 'mao-e':'M262 261 L243 266 L235 299 L248 325 H286 V286 Z',
 'torax-d':'M110 107 Q125 105 146 112 L149 151 Q148 161 132 164 Q100 166 93 145 L96 123 Z',
 'torax-e':'M190 107 Q175 105 154 112 L151 151 Q152 161 168 164 Q200 166 207 145 L204 123 Z',
 abdome:'M96 160 Q150 169 204 160 L196 222 Q150 229 104 222 Z',
 pelve:'M104 222 Q150 229 196 222 L204 265 Q185 285 157 296 H143 Q115 285 96 265 Z',
 'dorsal-d':'M106 104 L149 108 V201 Q125 216 111 231 L95 207 L91 160 Z',
 'dorsal-e':'M194 104 L151 108 V201 Q175 216 189 231 L205 207 L209 160 Z',
 lombar:'M112 200 Q150 209 188 200 L194 231 Q150 243 106 231 Z',
 'gluteo-d':'M105 231 Q125 224 148 240 V299 Q122 304 96 283 L91 261 Z',
 'gluteo-e':'M195 231 Q175 224 152 240 V299 Q178 304 204 283 L209 261 Z',
 'coxa-d':'M91 290 L146 295 L140 343 L135 374 Q116 381 95 375 L88 332 Z',
 'coxa-e':'M209 290 L154 295 L160 343 L165 374 Q184 381 205 375 L212 332 Z',
 'joelho-d':'M95 374 Q116 381 135 374 L135 401 L96 401 Z',
 'joelho-e':'M205 374 Q184 381 165 374 L165 401 L204 401 Z',
 'perna-d':'M96 401 H135 L131 444 L128 484 H98 L94 446 Z',
 'perna-e':'M204 401 H165 L169 444 L172 484 H202 L206 446 Z',
 'panturrilha-d':'M96 397 H135 L133 445 L128 484 H98 L94 444 Z',
 'panturrilha-e':'M204 397 H165 L167 445 L172 484 H202 L206 444 Z',
 'pe-d':'M98 484 H128 L139 520 H87 V501 Z',
 'pe-e':'M202 484 H172 L161 520 H213 V501 Z'
};
export const painRegions=legacyPainRegions.flatMap(([id,label,path,side])=>
 (side==='both'?['front','back']:[side]).map(face=>[face+'-'+id,label+' — '+(face==='front'?'frente':'costas'),regionContours[id],face])
);
const regionIds=new Set(painRegions.map(item=>item[0]));
// Legacy records did not distinguish the two faces. Preserve them once, on the original/default face.
export function normalizePainRegion(id){if(regionIds.has(id))return id;const original=legacyPainRegions.find(item=>item[0]===id);return original?(original[3]==='back'?'back-':'front-')+id:null}
export function normalizedPainRegions(ids){return [...new Set((ids||[]).map(normalizePainRegion).filter(Boolean))]}

export function evolutionPatientKey(appointment){
 if(appointment.patientId&&!String(appointment.patientId).includes('/'))return 'id:'+appointment.patientId;
 if(appointment.code&&!String(appointment.code).includes('/'))return 'code:'+appointment.code;
 return '';
}
let activeEvolutionDialog=null;
let mapSequence=0;
function node(tag,text,className){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(className)el.className=className;return el}
function button(text,handler,primary=false){const el=node('button',text,primary?'primary':'secondary');el.type='button';el.onclick=handler;return el}
function brDate(value){return String(value||'').slice(0,10).split('-').reverse().join('/')}
export function painDetailsOf(entry){
 let data=entry?.painDetails||{};if(typeof data==='string'){try{data=JSON.parse(data)}catch{return {}}}
 if(!data||typeof data!=='object'||Array.isArray(data))return {};
 return Object.fromEntries(Object.entries(data).filter(([id,text])=>normalizePainRegion(id)&&typeof text==='string'&&text.length<=2000).map(([id,text])=>[normalizePainRegion(id),text]));
}
function savedTime(entry){return entry.createdAt?.toDate?.().getTime()||Date.parse(entry.createdAt)||0}
export function latestEvolutionVersions(entries){
 const byId=new Map(entries.map(e=>[e.id,e])),groups=new Map();
 function root(e){let item=e;const seen=new Set();while(item.correctionOf&&byId.has(item.correctionOf)&&!seen.has(item.id)){seen.add(item.id);item=byId.get(item.correctionOf)}return item.correctionOf||item.id}
 for(const entry of entries){if(entry.kind==='body-map')continue;const key=root(entry),existing=groups.get(key);if(!existing||savedTime(entry)>=savedTime(existing))groups.set(key,entry)}
 return [...groups.values()];
}
export function createPainMap(root,selected,editable=true,onRegion=()=>{},options={}){
 const normalized=normalizedPainRegions([...selected]);selected.clear();normalized.forEach(id=>selected.add(id));
 let view=options.view||'front',startX=null,dragged=false;const instance='body-map-'+(++mapSequence),ns='http://www.w3.org/2000/svg';
 const wrapper=node('div',undefined,'evolution-body-map'),caption=node('p');
 const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 300 520');svg.classList.add('evolution-body-figure');svg.setAttribute('aria-label','Modelo corporal, frente e costas');svg.setAttribute('role','group');
 const turn=button('',()=>setView(view==='front'?'back':'front'));turn.classList.add('body-rotate-button');
 const turnLabel=node('span','Girar para costas','body-rotation-label');turn.append(turnLabel);
 const arrow=document.createElementNS(ns,'svg');arrow.setAttribute('viewBox','0 0 300 60');arrow.setAttribute('aria-hidden','true');arrow.classList.add('body-turn-arrow');arrow.innerHTML='<path d="M258 7 C293 29 255 52 167 53 L167 60 L133 42 L167 25 L167 34 C236 35 270 23 258 7Z"/><path d="M42 53 C7 31 45 8 133 7 L133 0 L167 18 L133 35 L133 26 C64 25 30 37 42 53Z"/>';turn.append(arrow);
 const stage=node('div',undefined,'body-model-stage');
 const edgeLeft=button('‹',()=>setView(view==='front'?'back':'front')),edgeRight=button('›',()=>setView(view==='front'?'back':'front'));edgeLeft.className='body-turn-edge body-turn-left';edgeRight.className='body-turn-edge body-turn-right';
 edgeLeft.setAttribute('aria-label','Girar corpo pela lateral esquerda');edgeRight.setAttribute('aria-label','Girar corpo pela lateral direita');
 stage.append(svg,edgeLeft,edgeRight,turn);
 const choices=node('details',undefined,'body-region-list');choices.append(node('summary','Selecionar região pelo nome'));const list=node('div',undefined,'evolution-region-options');choices.append(list);
 function setView(next){if(next===view)return;view=next;render();svg.animate?.([{transform:'scaleX(1)'},{transform:'scaleX(0.04)',offset:0.5},{transform:'scaleX(1)'}],{duration:260,easing:'ease-in-out'})}
 svg.addEventListener('pointerdown',event=>{startX=event.clientX;dragged=false});svg.addEventListener('pointerup',event=>{if(startX!==null&&Math.abs(event.clientX-startX)>35){dragged=true;setView(view==='front'?'back':'front')}startX=null});svg.addEventListener('pointercancel',()=>{startX=null});
 function imageElement(){const image=document.createElementNS(ns,'image');image.setAttribute('href','assets/body-atlas.png');image.setAttribute('x',view==='front'?'0':'-300');image.setAttribute('y','0');image.setAttribute('width','600');image.setAttribute('height','520');image.setAttribute('preserveAspectRatio','none');image.setAttribute('pointer-events','none');return image}
 function render(){
  caption.textContent=(view==='front'?'Frente':'Costas')+' — direita e esquerda do paciente';turnLabel.textContent=view==='front'?'Girar para costas':'Girar para frente';turn.setAttribute('aria-label',turnLabel.textContent);stage.dataset.face=view;svg.replaceChildren();list.replaceChildren();
  const defs=document.createElementNS(ns,'defs'),filter=document.createElementNS(ns,'filter');filter.id=instance+'-blue';const matrix=document.createElementNS(ns,'feColorMatrix');matrix.setAttribute('type','saturate');matrix.setAttribute('values','0');filter.setAttribute('color-interpolation-filters','sRGB');filter.append(matrix);const palette=document.createElementNS(ns,'feComponentTransfer');for(const [channel,values] of [['R','0 0 0 .23 .53 .71 .87 .93 1 1 1'],['G','.45 .5 .56 .69 .77 .85 .9 .95 1 1 1'],['B','.85 .9 .95 1 1 1 1 1 1 1 1']]){const component=document.createElementNS(ns,'feFunc'+channel);component.setAttribute('type','table');component.setAttribute('tableValues',values);palette.append(component)}const alpha=document.createElementNS(ns,'feFuncA');alpha.setAttribute('type','identity');palette.append(alpha);filter.append(palette);defs.append(filter);const silhouette=document.createElementNS(ns,'mask');silhouette.id=instance+'-silhouette';silhouette.setAttribute('mask-type','alpha');silhouette.style.maskType='alpha';silhouette.setAttribute('maskUnits','userSpaceOnUse');silhouette.setAttribute('x','0');silhouette.setAttribute('y','0');silhouette.setAttribute('width','300');silhouette.setAttribute('height','520');silhouette.append(imageElement());defs.append(silhouette);svg.append(defs,imageElement());
  for(const [id,label,path,side] of painRegions){
   if(side!=='both'&&side!==view)continue;const transform=view==='back'?'translate(300 0) scale(-1 1)':'scale(1 1)';
   if(selected.has(id)){
    const clip=document.createElementNS(ns,'clipPath');clip.id=instance+'-'+id;const shape=document.createElementNS(ns,'path');shape.setAttribute('d',path);shape.setAttribute('transform',transform);clip.append(shape);defs.append(clip);
    const overlay=document.createElementNS(ns,'g');overlay.setAttribute('clip-path','url(#'+clip.id+')');overlay.setAttribute('pointer-events','none');overlay.setAttribute('mask','url(#'+silhouette.id+')');overlay.classList.add('body-pain-overlay');const tinted=imageElement();tinted.setAttribute('filter','url(#'+filter.id+')');overlay.append(tinted);svg.append(overlay);
   }
   const hit=document.createElementNS(ns,'path');hit.setAttribute('d',path);hit.setAttribute('transform',transform);hit.dataset.region=id;hit.classList.add('region-hit');hit.style.setProperty('fill','transparent','important');hit.style.setProperty('stroke','none','important');hit.style.setProperty('pointer-events','all');hit.classList.toggle('selected',selected.has(id));hit.setAttribute('aria-label',label);hit.setAttribute('aria-pressed',String(selected.has(id)));hit.setAttribute('role',editable?'button':'img');const title=document.createElementNS(ns,'title');title.textContent=label;hit.append(title);
   function choose(){if(dragged){dragged=false;return}if(!editable)return;const added=!selected.has(id);if(added)selected.add(id);else selected.delete(id);render();onRegion(id,added)}
   if(editable){hit.setAttribute('tabindex','0');hit.onclick=choose;hit.onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();choose()}}}
   svg.append(hit);if(editable){const choice=button(label,choose);choice.setAttribute('aria-pressed',String(selected.has(id)));list.append(choice)}
  }
 }
 wrapper.append(caption,stage);if(editable)wrapper.append(choices);root.append(wrapper);wrapper.refresh=render;render();return wrapper;
}
export async function openPatientEvolution(appointment,services){
 if(activeEvolutionDialog?.open)return activeEvolutionDialog;
 if(!appointment?.patient||appointment.locked||appointment.cancelled)return;
 const key=evolutionPatientKey(appointment);if(!key){services.toast('Vincule o paciente a um cadastro com código antes de abrir a evolução.');return}
 const dialog=node('dialog',undefined,'patient-evolution-dialog');dialog.setAttribute('aria-label','Ficha de evolução do paciente');
 const header=node('header',undefined,'evolution-header'),heading=node('h2','Ficha de evolução'),close=button('Fechar',()=>leave(()=>dialog.close()));header.append(heading,close);
 const content=node('div',undefined,'evolution-content');dialog.append(header,content);document.body.append(dialog);dialog.showModal();activeEvolutionDialog=dialog;
 let entries=[],dirty=false,busy=false,closed=false,persistEditor=null;
 const beforeUnload=event=>{if(dirty||busy){event.preventDefault();event.returnValue=''}};window.addEventListener('beforeunload',beforeUnload);
 dialog.addEventListener('close',()=>{closed=true;window.removeEventListener('beforeunload',beforeUnload);if(activeEvolutionDialog===dialog)activeEvolutionDialog=null;dialog.remove()},{once:true});
 dialog.addEventListener('cancel',event=>{event.preventDefault();leave(()=>dialog.close())});
 async function leave(destination){if(busy)return;if(persistEditor&&await persistEditor()===false)return;persistEditor=null;dirty=false;destination()}
 function newest(list){return [...list].sort((a,b)=>savedTime(b)-savedTime(a)||String(b.id).localeCompare(String(a.id)))}
 function currentMap(){return newest(entries)[0]||{painRegions:[],painDetails:{},painNotes:''}}
 function versions(){return latestEvolutionVersions(entries).sort((a,b)=>String(b.date).localeCompare(String(a.date))||savedTime(b)-savedTime(a))}
 function rootId(entry){if(!entry)return '';const seen=new Set();let item=entry;while(item.correctionOf&&!seen.has(item.id)){seen.add(item.id);const parent=entries.find(e=>e.id===item.correctionOf);if(!parent)return item.correctionOf;item=parent}return item.id}
 function writable(entry){return entry.authorUid===services.uid}
 function baseData(original,kind){const record=original||appointment;return {appointmentId:original?.appointmentId||appointment.id,patientKey:original?.patientKey||key,patientName:original?.patientName||appointment.patient,patientCode:String(original?.patientCode??appointment.code??''),professional:record.professional,date:record.date,kind,correctionOf:original?rootId(original):''}}
 async function saveData(data,error){
  busy=true;close.disabled=true;const controls=[...content.querySelectorAll('button,input,textarea,select')].map(el=>[el,el.disabled]);controls.forEach(([el])=>{el.disabled=true});error.textContent='Salvando…';
  try{const saved=await services.save(data);entries.push(saved);dirty=false;error.textContent='Salvo';return saved}
  catch(err){error.textContent=err?.code==='permission-denied'?'Não foi possível salvar: confira seu vínculo e as regras do Firebase. Seu texto foi mantido.':'Não foi possível salvar. Seu texto foi mantido; tente novamente.';return null}
  finally{busy=false;close.disabled=false;controls.forEach(([el,disabled])=>{el.disabled=disabled})}
 }
 function overview(){
  persistEditor=null;dirty=false;content.replaceChildren();const history=versions(),byUpdate=newest(history),originals=entries.filter(e=>e.kind!=='body-map'&&!e.correctionOf).sort((a,b)=>String(a.date).localeCompare(String(b.date))||savedTime(a)-savedTime(b));
  const layout=node('div',undefined,'evolution-overview'),summary=node('section',undefined,'evolution-patient-summary');summary.append(node('span','Código: '+(appointment.code||'—'),'evolution-code'),node('h3',appointment.patient),node('p','EVA inicial: '+(originals[0]?.eva??'—')+' / 10'),node('p','EVA atual: '+(byUpdate[0]?.eva??'—')+' / 10'));
  if(byUpdate[0])summary.append(node('small','Última atualização: '+new Date(savedTime(byUpdate[0])).toLocaleString('pt-BR')));
  if(services.demo)summary.append(node('p','DEMONSTRAÇÃO — DADOS FICTÍCIOS','individual-demo-banner'));
  const thumb=node('div'),map=createPainMap(thumb,new Set(currentMap().painRegions||[]),false),mapButton=button('Ampliar corpo',()=>bodyEditor());mapButton.className='evolution-map-preview';mapButton.append(map.querySelector('svg'));layout.append(summary,mapButton);content.append(layout);
  content.append(button('Nova evolução — '+brDate(appointment.date),()=>evolutionEditor(),true));
  if(services.appointmentActions)content.append(button('Ações do agendamento (demonstração)',()=>{dialog.close();services.appointmentActions()}));
  const list=node('section',undefined,'evolution-history');list.append(node('h3','Evoluções do paciente'));
  if(!history.length)list.append(node('p','Nenhuma evolução registrada.'));
  for(const entry of history){const card=button('Evolução do dia '+brDate(entry.date)+' • EVA '+entry.eva+' / 10',()=>evolutionEditor(entry));card.className='evolution-history-card';card.append(node('small',(entry.authorName||entry.professional)+' • '+entry.professional));list.append(card)}content.append(list);
 }
 function discardButton(){return button('Descartar alterações',()=>{if(services.confirm('Descartar as alterações ainda não salvas?')){dirty=false;persistEditor=null;overview()}})}
 function bodyEditor(){
  content.replaceChildren();dirty=false;const original=currentMap(),selected=new Set(normalizedPainRegions(original.painRegions)),descriptions={...painDetailsOf(original)};let active=selected.values().next().value||null;
  content.append(button('Voltar e salvar',()=>leave(overview)),node('h3','Locais de dor'),node('p','Gire pela seta abaixo dos pés, pelas bordas laterais ou deslizando o corpo. Frente e costas têm marcações independentes. Toque em uma região para marcá-la e descrever a dor.'));
  const mapHost=node('div'),details=node('section',undefined,'body-region-editor'),error=node('p');error.setAttribute('role','status');error.setAttribute('aria-live','polite');
  const map=createPainMap(mapHost,selected,true,(id,added)=>{dirty=true;active=added?id:(active===id?null:active);error.textContent='';renderRegion()});
  function renderRegion(){
   details.replaceChildren();if(!active){details.append(node('p','Selecione uma região do corpo.'));return}
   const region=painRegions.find(item=>item[0]===active),label=node('label','Descrever a dor — '+region[1]),input=node('textarea');input.rows=4;input.maxLength=2000;input.name='regionDescription';input.required=true;input.dataset.region=active;input.value=descriptions[active]||'';input.oninput=()=>{descriptions[active]=input.value;dirty=true};label.append(input);details.append(label);
   const remove=button('Remover marcação desta região',()=>{selected.delete(active);delete descriptions[active];active=null;dirty=true;map.refresh();renderRegion()});details.append(remove);
  }
  renderRegion();content.append(mapHost,details,error,button('Fechar e salvar',()=>leave(overview),true),discardButton());
  persistEditor=async()=>{
   if(!dirty)return true;const missing=[...selected].filter(id=>!String(descriptions[id]||'').trim());if(missing.length){active=missing[0];renderRegion();error.textContent='Descreva o quadro clínico de cada região marcada. Falta: '+missing.map(id=>painRegions.find(region=>region[0]===id)?.[1]||id).join('; ')+'.';details.querySelector('textarea')?.focus();return false}const painDetails={};for(const id of selected){const value=String(descriptions[id]||'').trim();if(value)painDetails[id]=value}
   const ownOriginal=original.kind==='body-map'&&writable(original)?original:null;
   return Boolean(await saveData({...baseData(ownOriginal,'body-map'),text:'',eva:null,painRegions:[...selected],painDetails,painNotes:original.painNotes||''},error));
  };
 }
 function evolutionEditor(original=null){
  content.replaceChildren();dirty=false;const editable=!original||writable(original),form=node('form');
  form.append(button('Voltar e salvar',()=>leave(overview)),node('h3','Evolução do dia '+brDate(original?.date||appointment.date)));
  if(original)form.append(node('p',(original.authorName||original.professional)+' • '+original.professional));
  const label=node('label','Descrever a evolução do paciente'),text=node('textarea');text.name='evolution';text.rows=9;text.maxLength=20000;text.required=true;text.value=original?.text||'';text.readOnly=!editable;label.append(text);form.append(label);
  const evaLabel=node('label','EVA atual (0 a 10)'),eva=node('select');eva.name='eva';eva.required=true;eva.disabled=!editable;const blank=node('option','Selecione');blank.value='';eva.append(blank);for(let i=0;i<=10;i++){const option=node('option',String(i));option.value=String(i);eva.append(option)}eva.value=String(original?.eva??'');evaLabel.append(eva);form.append(evaLabel);
  const error=node('p');error.setAttribute('role','status');error.setAttribute('aria-live','polite');form.append(error);
  form.oninput=()=>{if(editable)dirty=true};form.onchange=()=>{if(editable)dirty=true};
  if(editable){const save=node('button','Fechar e salvar','primary');save.type='submit';form.append(save,discardButton())}
  else form.append(node('p','Registro de outro profissional: somente leitura.'));
  if(original){const trail=entries.filter(e=>e.kind!=='body-map'&&rootId(e)===rootId(original));if(trail.length>1){const audit=node('details');audit.append(node('summary','Histórico de alterações'));for(const item of newest(trail))audit.append(node('p',new Date(savedTime(item)).toLocaleString('pt-BR')+' • EVA '+item.eva+' • '+item.text,'evolution-note'));form.append(audit)}}
  persistEditor=async()=>{
   if(!dirty||!editable)return true;
   if(!text.value.trim()||eva.value===''||!form.reportValidity()){error.textContent='Descreva a evolução e informe uma EVA entre 0 e 10 para salvar.';return false}
   const map=currentMap();return Boolean(await saveData({...baseData(original,'evolution'),text:text.value.trim(),eva:Number(eva.value),painRegions:normalizedPainRegions(map.painRegions),painDetails:{...painDetailsOf(map)},painNotes:map.painNotes||''},error));
  };
  form.onsubmit=event=>{event.preventDefault();if(editable)dirty=true;leave(overview)};content.append(form);text.focus();
 }
 content.append(node('p','Carregando histórico…'));
 try{entries=await services.load(key);if(!closed)overview()}
 catch(error){if(!closed){content.replaceChildren(node('p','Não foi possível carregar o histórico. Confira sua conexão e as regras de acesso no Firebase.'));content.append(button('Tentar novamente',()=>{dialog.close();openPatientEvolution(appointment,services)}))}}
 return dialog;
}

