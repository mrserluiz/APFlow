const permanent=value=>Boolean(String(value??'').trim()&&!/^0+$/.test(String(value).trim()));
export function evaluationIdentityKeys(record={}){const keys=[],id=record.patientDocId||record.patientId;if(id)keys.push('id:'+id);if(permanent(record.code))keys.push('code:'+String(record.code).trim());return keys}
export function isEvaluationPatient(record={},evaluationRecords=[]){
 if(record.evaluationPatient===true||record.patientCategory==='evaluation')return true;
 const keys=evaluationIdentityKeys(record),id=record.patientDocId||record.patientId;return keys.length>0&&evaluationRecords.some(item=>{const otherId=item.patientDocId||item.patientId;return !(id&&otherId&&String(id)!==String(otherId))&&evaluationIdentityKeys(item).some(key=>keys.includes(key))});
}
export function mergeEvaluationPatients(patients=[],evaluationRecords=[]){
 const activeIds=new Set(evaluationRecords.filter(item=>item.patient&&!item.cancelled&&!item.locked).map(item=>item.evaluationAppointmentId||item.id)),definitiveIds=new Set(evaluationRecords.filter(item=>evaluationIdentityKeys(item).length).map(item=>item.evaluationAppointmentId||item.id));
 const result=patients.filter(item=>!(item.provisionalPatient&&item.evaluationAppointmentId&&(!activeIds.has(item.evaluationAppointmentId)||definitiveIds.has(item.evaluationAppointmentId)))).map(item=>({...item})),aliases=new Map(),provisional=new Map();
 function index(item){evaluationIdentityKeys(item).forEach(key=>aliases.set(key,item));if(item.evaluationAppointmentId)provisional.set(item.evaluationAppointmentId,item)}
 result.forEach(index);
 for(const appointment of evaluationRecords){
  if(!appointment.patient||appointment.cancelled||appointment.locked)continue;
  const keys=evaluationIdentityKeys(appointment),appointmentId=appointment.evaluationAppointmentId||appointment.id;
  let patient=keys.map(key=>aliases.get(key)).find(Boolean)||(!keys.length&&appointmentId?provisional.get(appointmentId):null);
  const appointmentPatientId=appointment.patientDocId||appointment.patientId,candidateId=patient?.patientDocId||patient?.patientId;if(appointmentPatientId&&candidateId&&String(appointmentPatientId)!==String(candidateId))patient=null;
  if(!patient){patient={...appointment,id:'',patientDocId:appointment.patientDocId||appointment.patientId||'',patientId:appointment.patientId||appointment.patientDocId||'',evaluationAppointmentId:appointmentId,provisionalPatient:!keys.length};result.push(patient)}
  const newer=!patient.evaluationDate||String(appointment.date||'')>=patient.evaluationDate;
  patient.evaluationPatient=true;patient.patientCategory='evaluation';
  if(newer){patient.evaluationAppointmentId=appointmentId;patient.evaluationDate=appointment.date||appointment.evaluationDate||'';patient.evaluationTime=appointment.time||appointment.evaluationTime||'';patient.evaluationProfessional=appointment.professional||appointment.evaluationProfessional||''}
  index(patient);
 }
 return result;
}
export function evaluationPatientLabel(record={}){if(!record.evaluationPatient&&record.patientCategory!=='evaluation')return '';const date=record.evaluationDate?String(record.evaluationDate).split('-').reverse().join('/'):'';return 'Avaliação'+(date?' • '+date:'')+(record.evaluationTime?' às '+record.evaluationTime:'')+(record.provisionalPatient?' • Sem cadastro, código 0':'')}
export function markEvaluationPatient(element,record,evaluationRecords=[]){if(!element)return;const marked=isEvaluationPatient(record,evaluationRecords);element.classList.toggle('evaluation-patient-name',marked);if(marked)element.title='Paciente da agenda de Avaliação';else if(element.title==='Paciente da agenda de Avaliação')element.removeAttribute('title');return marked}
