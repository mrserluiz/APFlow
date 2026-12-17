import {applyPatientRiskColor} from './patient-risk.js?v=20261217-14';
import {isEvaluationPatient} from './evaluation-patients.js?v=20261217-06';
import {rememberEvaluationPosition,restoreEvaluationPosition,evaluationPositionKey,evaluationPeriodPreference} from './evaluation-position.js?v=20261217-06';
import {agendaTimes,isEvaluationAgenda} from './agenda-settings.js?v=20261217-04';
export {isEvaluationAgenda};
export const evaluationAgendaTimes=agendaTimes;
export function appointmentPatientMetadata(patient={},previous={}){
 const selectedId=patient.patientDocId||patient.patientId||patient.id,previousId=previous.patientId;
 const samePatient=selectedId&&previousId?String(selectedId)===String(previousId):Boolean(patient.code&&previous.code&&!/^0+$/.test(String(patient.code))&&String(patient.code)===String(previous.code));
 return {medicalRecord:String(patient.medicalRecord??(samePatient?previous.medicalRecord:'')??''),lastVisit:patient.lastVisit??(samePatient?previous.lastVisit:'')??''};
}
function cell(row,value,className){const td=document.createElement('td');td.textContent=value??'';if(className)td.className=className;row.append(td);return td}
function displayDate(value){const raw=String(value||'').slice(0,10);return /^\d{4}-\d{2}-\d{2}$/.test(raw)?raw.split('-').reverse().join('/'):raw||'—'}
const selectedEvaluationPeriods=new WeakMap();
export function renderEvaluationAgenda(root,records,day,profile={},options={}){
 const active=records.filter(item=>item.date===day&&!item.cancelled&&(item.patient||item.locked===true));
 const times=[...new Set([...evaluationAgendaTimes(profile),...active.map(item=>String(item.time||'')).filter(time=>/^\d{2}:\d{2}$/.test(time))])].sort();
 const agendaKey=profile.professionalName||profile.name||profile.id||'agenda';
 let preferences=selectedEvaluationPeriods.get(root);if(!preferences){preferences=new Map();selectedEvaluationPeriods.set(root,preferences)}
 const available={manha:times.some(time=>time<'12:00'),tarde:times.some(time=>time>='12:00')};
 const preferenceKey=JSON.stringify([options.storageNamespace||'session',agendaKey]);let selected=preferences.get(preferenceKey)||evaluationPeriodPreference(options.storageNamespace,agendaKey);if(!selected||!available[selected])selected=available.manha?'manha':'tarde';preferences.set(preferenceKey,selected);
 const tabs=document.createElement('div');tabs.className='evaluation-period-tabs';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Período da agenda');
 const periodButtons={};for(const [period,label] of [['manha','Manhã'],['tarde','Tarde']]){const button=document.createElement('button');button.type='button';button.className='secondary';button.textContent=label;button.disabled=!available[period];button.onclick=()=>{rememberEvaluationPosition(wrapper);selected=period;preferences.set(preferenceKey,period);evaluationPeriodPreference(options.storageNamespace,agendaKey,period);applyPeriod();restoreEvaluationPosition(wrapper)};periodButtons[period]=button;tabs.append(button)}
 const wrapper=document.createElement('div');wrapper.className='evaluation-list-scroll';wrapper.setAttribute('role','region');wrapper.setAttribute('aria-label','Agenda de avaliação em listagem');wrapper.tabIndex=0;
 const table=document.createElement('table');table.className='evaluation-agenda-table';const caption=document.createElement('caption');caption.textContent=(isEvaluationAgenda(profile)?'Avaliação':profile.professionalName||profile.name||'Agenda')+' — '+displayDate(day);table.append(caption);
 const head=document.createElement('thead'),header=document.createElement('tr');for(const label of ['Hora','Nome do paciente','Presença','Cobrança','Convênio',isEvaluationAgenda(profile)?'Tipo de avaliação':'Tipo de atendimento','Última visita','Nº prontuário']){const th=document.createElement('th');th.scope='col';th.textContent=label;header.append(th)}head.append(header);table.append(head);
 const body=document.createElement('tbody');
 for(const time of times){const appointments=active.filter(item=>item.time===time).sort((a,b)=>(Number(a.column)||1)-(Number(b.column)||1)||String(a.id).localeCompare(String(b.id)));if(!appointments.length)appointments.push(null);
  for(const item of appointments){const row=document.createElement('tr'),column=Number(item?.column)||1;row.dataset.time=time;row.dataset.column=String(column);row.classList.toggle('evaluation-locked',item?.locked===true);row.classList.toggle('evaluation-occupied',Boolean(item?.patient));
   cell(row,time,'evaluation-time');const nameCell=cell(row,item?.locked?'🔒 HORÁRIO TRAVADO':item?.patient||'Horário livre','evaluation-patient');if(item?.patient&&(isEvaluationAgenda(profile)||isEvaluationPatient(item,options.evaluationPatients||[])))nameCell.classList.add('evaluation-patient-name');if(item?.patient)applyPatientRiskColor(nameCell,item);
   const presence=cell(row,item?.patient&&item.present?'✅':'','evaluation-status');presence.setAttribute('aria-label',item?.patient?(item.present?'Presença confirmada':'Presença não confirmada'):'');
   const billed=cell(row,item?.patient&&item.billed?'💼':'','evaluation-status');billed.setAttribute('aria-label',item?.patient?(item.billed?'Atendimento cobrado':'Atendimento não cobrado'):'');
   cell(row,item?.agreement||'');cell(row,item?.treatment||'');cell(row,item?.patient?displayDate(item.lastVisit):'');const record=cell(row,item?.patient?(item.medicalRecord||((item.provisionalPatient||(!item.patientId&&/^0+$/.test(String(item.code||''))))?'0':'—')):'');if(item?.code)record.title='Código do paciente: '+item.code;
   const enabled=Boolean(options.onActivate)&&(!options.canActivate||options.canActivate(item));if(enabled){row.tabIndex=0;row.setAttribute('aria-label',time+' — '+(item?.locked?'Horário travado':item?.patient||'Horário livre'));row.addEventListener('click',()=>options.onActivate(time,column,item,row));row.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();options.onActivate(time,column,item,row)}});if(options.onDoubleActivate)row.addEventListener('dblclick',event=>{event.preventDefault();options.onDoubleActivate(time,column,item,row)})}
   body.append(row);
  }
 }
 function applyPeriod(){
  wrapper.dataset.positionKey=evaluationPositionKey(options.storageNamespace,agendaKey,day,selected);
  for(const [period,button] of Object.entries(periodButtons)){button.setAttribute('aria-pressed',String(period===selected));button.classList.toggle('active',period===selected)}
  for(const row of body.children)row.hidden=(row.dataset.time<'12:00'?'manha':'tarde')!==selected;
  caption.textContent=(isEvaluationAgenda(profile)?'Avaliação':profile.professionalName||profile.name||'Agenda')+' — '+displayDate(day)+' — '+(selected==='manha'?'Manhã':'Tarde');
 }
 applyPeriod();table.append(body);wrapper.append(table);root.append(tabs,wrapper);
 wrapper.addEventListener('scroll',()=>rememberEvaluationPosition(wrapper),{passive:true});
 const measureHeader=()=>{const height=caption.getBoundingClientRect().height;if(height>0)wrapper.style.setProperty('--evaluation-caption-height',height+'px')};measureHeader();restoreEvaluationPosition(wrapper);
 if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>{if(wrapper.isConnected){measureHeader();restoreEvaluationPosition(wrapper)}});
 if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(measureHeader);observer.observe(caption);wrapper.addEventListener('evaluation-dispose',()=>observer.disconnect(),{once:true})}
 return wrapper;
}

