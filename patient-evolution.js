// Ficha de evolução: interface independente; persistência fornecida pela aplicação.
export const painRegions=[
 ['cabeca','Cabeça','M91 17 Q120 0 149 17 L146 67 Q120 89 94 67 Z','both'],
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
 ['pe-d','Tornozelo / pé direito','M83 474 L102 474 L105 500 L70 500 L70 488 Z','both'],
 ['pe-e','Tornozelo / pé esquerdo','M157 474 L138 474 L135 500 L170 500 L170 488 Z','both']
];
export function evolutionPatientKey(appointment){
 if(appointment.patientId&&!String(appointment.patientId).includes('/'))return 'id:'+appointment.patientId;
 if(appointment.code&&!String(appointment.code).includes('/'))return 'code:'+appointment.code;
 return '';
}
let activeEvolutionDialog=null;
function node(tag,text,className){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(className)el.className=className;return el}
function button(text,handler,primary=false){const el=node('button',text,primary?'primary':'secondary');el.type='button';el.onclick=handler;return el}
function brDate(value){return String(value||'').slice(0,10).split('-').reverse().join('/')}
export function createPainMap(root,selected,editable=true,onChange=()=>{}){
 let view='front';const wrapper=node('div',undefined,'evolution-body-map');
 const caption=node('p'),turn=button('Ver costas',()=>{view=view==='front'?'back':'front';render()});
 const figure=document.createElementNS('http://www.w3.org/2000/svg','svg');figure.setAttribute('viewBox','0 0 240 520');figure.setAttribute('aria-label','Mapa corporal esquemático');figure.setAttribute('role','group');
 const choices=node('div',undefined,'evolution-region-options');
 function toggle(id){if(!editable)return;selected.has(id)?selected.delete(id):selected.add(id);render();onChange()}
 function render(){
  caption.textContent=(view==='front'?'Frente':'Costas')+' — direita e esquerda do paciente';turn.textContent=view==='front'?'Ver costas':'Ver frente';figure.replaceChildren();choices.replaceChildren();
  for(const [id,label,path,side] of painRegions){
   if(side!=='both'&&side!==view)continue;
   const region=document.createElementNS('http://www.w3.org/2000/svg','path');
   // A visão posterior espelha as laterais anatômicas.
   region.setAttribute('d',path);if(view==='back')region.setAttribute('transform','translate(240 0) scale(-1 1)');region.dataset.region=id;
   region.classList.toggle('selected',selected.has(id));region.setAttribute('aria-label',label);region.setAttribute('aria-pressed',String(selected.has(id)));region.setAttribute('role',editable?'button':'img');
   const title=document.createElementNS('http://www.w3.org/2000/svg','title');title.textContent=label;region.append(title);
   if(editable){region.setAttribute('tabindex','0');region.onclick=()=>toggle(id);region.onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();toggle(id)}}}
   figure.append(region);
   const labelEl=node('label'),input=document.createElement('input');input.type='checkbox';input.checked=selected.has(id);input.disabled=!editable;input.onchange=()=>toggle(id);labelEl.append(input,node('span',label));choices.append(labelEl);
  }
 }
 wrapper.append(caption,figure,turn,choices);root.append(wrapper);render();return wrapper;
}
export async function openPatientEvolution(appointment,services){
 if(activeEvolutionDialog?.open)return activeEvolutionDialog;
 if(!appointment?.patient||appointment.locked||appointment.cancelled)return;
 const key=evolutionPatientKey(appointment);
 if(!key){services.toast('Vincule o paciente a um cadastro com código antes de abrir a evolução.');return}
 const dialog=node('dialog',undefined,'patient-evolution-dialog');dialog.setAttribute('aria-label','Ficha de evolução do paciente');
 const header=node('header',undefined,'evolution-header'),heading=node('h2','Ficha de evolução'),close=button('Fechar',()=>dialog.close());header.append(heading,close);
 const content=node('div',undefined,'evolution-content');dialog.append(header,content);document.body.append(dialog);dialog.showModal();activeEvolutionDialog=dialog;
 let entries=[],draftDirty=false,saving=false,closed=false;
 dialog.addEventListener('close',()=>{closed=true;if(activeEvolutionDialog===dialog)activeEvolutionDialog=null;dialog.remove()},{once:true});
 function closeSafe(event){if(saving){event?.preventDefault();return}if(draftDirty&&!services.confirm('Descartar a evolução ainda não salva?')){event?.preventDefault();return}dialog.close()}
 close.onclick=()=>closeSafe();dialog.addEventListener('cancel',event=>{event.preventDefault();closeSafe()});
 const sorted=()=>[...entries].sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.createdAt?.toDate?.().toISOString()||b.createdAt||'').localeCompare(String(a.createdAt?.toDate?.().toISOString()||a.createdAt||''))||String(b.id).localeCompare(String(a.id)));
 function overview(){
  draftDirty=false;content.replaceChildren();const summary=node('section',undefined,'evolution-patient-summary');
  summary.append(node('span','Código: '+(appointment.code||'—'),'evolution-code'),node('h3',appointment.patient));
  const history=sorted(),chronological=[...history].reverse();
  summary.append(node('p','EVA inicial: '+(chronological[0]?.eva??'—')+' / 10'),node('p','EVA atual: '+(history[0]?.eva??'—')+' / 10'));
  if(services.demo)summary.append(node('p','DEMONSTRAÇÃO — DADOS FICTÍCIOS','individual-demo-banner'));
  summary.append(node('p','Histórico das agendas autorizadas. EVA: 0 = sem dor; 10 = dor máxima.'));
  const overviewLayout=node('div',undefined,'evolution-overview'),thumbnail=node('div');
  const miniMap=createPainMap(thumbnail,new Set(history[0]?.painRegions||[]),false);
  const mapButton=button('Mapa corporal',()=>{body.open=true;body.scrollIntoView?.({block:'start',behavior:'smooth'})});mapButton.className='evolution-map-preview';mapButton.append(miniMap.querySelector('svg'));overviewLayout.append(summary,mapButton);content.append(overviewLayout);
  const body=node('details',undefined,'evolution-map-details');body.append(node('summary','Ver mapa corporal e locais de dor'));createPainMap(body,new Set(history[0]?.painRegions||[]),false);if(history[0]?.painNotes)body.append(node('p',history[0].painNotes));content.append(body);
  content.append(button('Nova evolução — '+brDate(appointment.date),()=>editor(),true));
  if(services.appointmentActions)content.append(button('Ações do agendamento (demonstração)',()=>{dialog.close();services.appointmentActions()}));
  const list=node('section',undefined,'evolution-history');list.append(node('h3','Evoluções do paciente'));
  if(!history.length)list.append(node('p','Nenhuma evolução registrada.'));
  for(const entry of history){const card=button('Evolução do dia '+brDate(entry.date)+' • EVA '+entry.eva+' / 10',()=>viewEntry(entry));card.className='evolution-history-card';card.append(node('small',(entry.authorName||entry.professional)+' • '+entry.professional+(entry.correctionOf?' • Complemento / correção':'')));list.append(card)}
  content.append(list);
 }
 function viewEntry(entry){
  content.replaceChildren();content.append(button('Voltar ao histórico',overview),node('h3','Evolução do dia '+brDate(entry.date)),node('p',(entry.authorName||entry.professional)+' • '+entry.professional));
  if(entry.correctionOf)content.append(node('p','Complemento / correção de um registro anterior. O original permanece no histórico.'));
  content.append(node('p',entry.text,'evolution-note'),node('strong','EVA: '+entry.eva+' / 10'));createPainMap(content,new Set(entry.painRegions||[]),false);content.append(node('p',entry.painNotes||'Sem descrição adicional da dor.'));
  if(entry.authorUid===services.uid&&entry.appointmentId===appointment.id)content.append(button('Complementar / corrigir',()=>editor(entry)));
 }
 function editor(original=null){
  content.replaceChildren();draftDirty=false;const form=node('form'),selected=new Set(original?.painRegions||[]);
  const back=button('Voltar',()=>{if(!draftDirty||services.confirm('Descartar a evolução ainda não salva?'))overview()});
  form.append(back,node('h3',(original?'Complemento / correção':'Evolução do dia')+' '+brDate(appointment.date)));
  const textLabel=node('label','Descrever a evolução do paciente'),text=node('textarea');text.name='evolution';text.required=true;text.maxLength=20000;text.rows=8;text.value=original?.text||'';textLabel.append(text);form.append(textLabel);
  const evaLabel=node('label','EVA atual (0 a 10)'),eva=node('select');eva.name='eva';eva.required=true;const blank=node('option','Selecione');blank.value='';eva.append(blank);for(let i=0;i<=10;i++){const option=node('option',String(i));option.value=String(i);eva.append(option)}eva.value=String(original?.eva??'');evaLabel.append(eva);form.append(evaLabel);
  const map=node('details');map.append(node('summary','Marcar / descrever os locais de dor'));createPainMap(map,selected,true,()=>{draftDirty=true});
  const painLabel=node('label','Descrição da dor local'),pain=node('textarea');pain.name='painNotes';pain.rows=3;pain.maxLength=4000;pain.value=original?.painNotes||'';painLabel.append(pain);map.append(painLabel);form.append(map);
  const error=node('p');error.setAttribute('role','alert');form.append(error);const save=node('button','Fechar e salvar','primary');save.type='submit';form.append(save);
  form.addEventListener('input',()=>{draftDirty=true});form.addEventListener('change',()=>{draftDirty=true});
  form.onsubmit=async event=>{
   event.preventDefault();if(saving)return;
   if(!text.value.trim()||eva.value===''||!form.reportValidity()){error.textContent='Descreva a evolução e informe uma EVA entre 0 e 10.';return}
   saving=true;save.disabled=true;back.disabled=true;close.disabled=true;error.textContent='';
   try{
    const entry=await services.save({appointmentId:appointment.id,patientKey:key,patientName:appointment.patient,patientCode:String(appointment.code||''),professional:appointment.professional,date:appointment.date,text:text.value.trim(),eva:Number(eva.value),painRegions:[...selected],painNotes:pain.value.trim(),correctionOf:original?.id||''});
    entries.push(entry);draftDirty=false;services.toast('Evolução salva.','success');if(!closed)overview();
   }catch(err){error.textContent=err?.code==='permission-denied'?'Sem permissão para salvar. Confira o vínculo da agenda e a publicação das regras no Firebase.':'Não foi possível salvar. Seu texto foi mantido; tente novamente.'}
   finally{saving=false;save.disabled=false;back.disabled=false;close.disabled=false}
  };
  content.append(form);text.focus();
 }
 content.append(node('p','Carregando histórico…'));
 try{entries=await services.load(key);if(!closed)overview()}
 catch(error){if(!closed){content.replaceChildren(node('p','Não foi possível carregar o histórico. Confira sua conexão e as regras de acesso no Firebase.'));content.append(button('Tentar novamente',()=>{dialog.close();openPatientEvolution(appointment,services)}))}}
 return dialog;
}
