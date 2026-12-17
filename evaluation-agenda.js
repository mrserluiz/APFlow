import {agendaTimes,isEvaluationAgenda} from './agenda-settings.js?v=20261217-02';
export {isEvaluationAgenda};
export const evaluationAgendaTimes=agendaTimes;
export function appointmentPatientMetadata(patient={},previous={}){
 const selectedId=patient.patientDocId||patient.patientId||patient.id,previousId=previous.patientId;
 const samePatient=selectedId&&previousId?String(selectedId)===String(previousId):Boolean(patient.code&&previous.code&&String(patient.code)===String(previous.code));
 return {medicalRecord:String(patient.medicalRecord??(samePatient?previous.medicalRecord:'')??''),lastVisit:patient.lastVisit??(samePatient?previous.lastVisit:'')??''};
}
function cell(row,value,className){const td=document.createElement('td');td.textContent=value??'';if(className)td.className=className;row.append(td);return td}
function displayDate(value){const raw=String(value||'').slice(0,10);return /^\d{4}-\d{2}-\d{2}$/.test(raw)?raw.split('-').reverse().join('/'):raw||'—'}
export function renderEvaluationAgenda(root,records,day,profile={},options={}){
 const active=records.filter(item=>item.date===day&&!item.cancelled&&(item.patient||item.locked===true));
 const times=[...new Set([...evaluationAgendaTimes(profile),...active.map(item=>String(item.time||'')).filter(time=>/^\d{2}:\d{2}$/.test(time))])].sort();
 const wrapper=document.createElement('div');wrapper.className='evaluation-list-scroll';wrapper.setAttribute('role','region');wrapper.setAttribute('aria-label','Agenda de avaliação em listagem');wrapper.tabIndex=0;
 const table=document.createElement('table');table.className='evaluation-agenda-table';const caption=document.createElement('caption');caption.textContent=(isEvaluationAgenda(profile)?'Avaliação':profile.professionalName||profile.name||'Agenda')+' — '+displayDate(day);table.append(caption);
 const head=document.createElement('thead'),header=document.createElement('tr');for(const label of ['Hora','Nome do paciente','Presença','Cobrança','Convênio',isEvaluationAgenda(profile)?'Tipo de avaliação':'Tipo de atendimento','Última visita','Nº prontuário']){const th=document.createElement('th');th.scope='col';th.textContent=label;header.append(th)}head.append(header);table.append(head);
 const body=document.createElement('tbody');
 for(const time of times){const appointments=active.filter(item=>item.time===time).sort((a,b)=>(Number(a.column)||1)-(Number(b.column)||1)||String(a.id).localeCompare(String(b.id)));if(!appointments.length)appointments.push(null);
  for(const item of appointments){const row=document.createElement('tr'),column=Number(item?.column)||1;row.dataset.time=time;row.dataset.column=String(column);row.classList.toggle('evaluation-locked',item?.locked===true);row.classList.toggle('evaluation-occupied',Boolean(item?.patient));
   cell(row,time,'evaluation-time');cell(row,item?.locked?'🔒 HORÁRIO TRAVADO':item?.patient||'Horário livre','evaluation-patient');
   const presence=cell(row,item?.patient&&item.present?'✅':'','evaluation-status');presence.setAttribute('aria-label',item?.patient?(item.present?'Presença confirmada':'Presença não confirmada'):'');
   const billed=cell(row,item?.patient&&item.billed?'💼':'','evaluation-status');billed.setAttribute('aria-label',item?.patient?(item.billed?'Atendimento cobrado':'Atendimento não cobrado'):'');
   cell(row,item?.agreement||'');cell(row,item?.treatment||'');cell(row,item?.patient?displayDate(item.lastVisit):'');const record=cell(row,item?.patient?(item.medicalRecord||'—'):'');if(item?.code)record.title='Código do paciente: '+item.code;
   const enabled=Boolean(options.onActivate)&&(!options.canActivate||options.canActivate(item));if(enabled){row.tabIndex=0;row.setAttribute('aria-label',time+' — '+(item?.locked?'Horário travado':item?.patient||'Horário livre'));row.addEventListener('click',()=>options.onActivate(time,column,item,row));row.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();options.onActivate(time,column,item,row)}});if(options.onDoubleActivate)row.addEventListener('dblclick',event=>{event.preventDefault();options.onDoubleActivate(time,column,item,row)})}
   body.append(row);
  }
 }
 table.append(body);wrapper.append(table);root.append(wrapper);return wrapper;
}
