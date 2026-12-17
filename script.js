import {applyPatientRiskColor,setRiskPatients,riskClassificationFor} from './patient-risk.js?v=20261217-14';
import {initializeFloatingLists,initializeProfessionalSearch} from './floating-lists.js?v=20261217-11';
import {mergeEvaluationPatients,isEvaluationPatient,markEvaluationPatient,evaluationPatientLabel,evaluationIdentityKeys} from './evaluation-patients.js?v=20261217-06';
import {rememberEvaluationPosition,restoreEvaluationPosition,disposeEvaluationLists} from './evaluation-position.js?v=20261217-06';
import { agendaConfiguration, agendaTimes, agendaSlotGroups, isListAgenda, openAgendaSettings, agendaProfilePatch } from './agenda-settings.js?v=20261217-06';
import { isEvaluationAgenda, evaluationAgendaTimes, renderEvaluationAgenda, appointmentPatientMetadata } from './evaluation-agenda.js?v=20261217-14';
import { openPatientEvolution } from './patient-evolution.js?v=20261217-06';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.3.0/firebase-app.js';
import { getAnalytics, isSupported } from 'https://www.gstatic.com/firebasejs/12.3.0/firebase-analytics.js';
import { browserLocalPersistence, browserSessionPersistence, createUserWithEmailAndPassword, getAuth, onAuthStateChanged, sendPasswordResetEmail, setPersistence, signInWithEmailAndPassword, signOut, updateProfile } from 'https://www.gstatic.com/firebasejs/12.3.0/firebase-auth.js';
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, getFirestore, onSnapshot, runTransaction, orderBy, query, serverTimestamp, setDoc, updateDoc, where, writeBatch } from 'https://www.gstatic.com/firebasejs/12.3.0/firebase-firestore.js';
import { getFunctions, httpsCallable } from 'https://www.gstatic.com/firebasejs/12.3.0/firebase-functions.js';

const firebaseConfig={
 apiKey:'AIzaSyCoRrH2gCwMvqPgFNEWpr8vlEAgNyOdWfc',
 authDomain:'apflow-clinic.firebaseapp.com',
 projectId:'apflow-clinic',
 storageBucket:'apflow-clinic.firebasestorage.app',
 messagingSenderId:'223616211892',
 appId:'1:223616211892:web:bbfb97508736e49da630e1',
 measurementId:'G-PTJEZ10EFM'
};
const firebaseApp=initializeApp(firebaseConfig);
const db=getFirestore(firebaseApp);
const auth=getAuth(firebaseApp);
const functions=getFunctions(firebaseApp,'southamerica-east1');
const adminUpdateUserAccess=httpsCallable(functions,'adminUpdateUserAccess');
const accessCodeHash='aa856b786ce69faea3a86585ad904714bf6e3ff66ac9c5e139b1396e5dc7bebe';
isSupported().then(supported=>{if(supported)getAnalytics(firebaseApp)}).catch(()=>{});

let reports=[];
let requestPatientPool=[];
let patientDirectoryPool=[];
let activePatientRecord=null;
let patientRecordNotesDirty=false;
let reportReminderTimer=null;
let selectPatientAfterRegistration=false;
let therapists=[];
let appointments=[];let stopAppointments=null;
let evaluationPatientRecords=[];let evaluationIndexStops=[];let evaluationIndexSignature='';
let agendaSelectionScope='';let agendaMode=null;let moveSource=null;let selectedAgendaAppointment=null;let pendingScheduleAction=null;let pendingChargeAppointment=null;let appointmentContext='agendar';
const defaultAuthorizationPortals=[{id:'orizon-brasil',name:'Orizon Brasil',url:'https://www.orizonbrasil.com.br/acesso-restrito.html',iconUrl:'',openMode:'internal',active:true,order:1,isDefault:true}];
let portals=[...defaultAuthorizationPortals];let portalsConnected=false;let currentUserIsAdmin=false;let currentUserRole='equipe';let adminFunctionsEnabled=true;let currentPortalUrl='';let activeClinicalReport=null;let pendingClinicalStart=null;let currentIndividualProfile=null;
const defaultProcedures=['Avaliações','Médico','Cinesio Manhã','Eletro Manhã','Cinesio Tarde','Eletro Tarde','Acupuntura','RPG','Hidroterapia','Pilates','Uro-Ginecológica','Cirurgia','Osteopatia','Programa Longevidade','Massagem','Terapia Ocupacional','Quiropraxia'];
let procedures=[...defaultProcedures];
const clinicTreatmentTypes=["Aurículo","Aval - Acup","Aval - C.A","Aval - Dinamômetro","Aval - Facial","Aval - Fisio","Aval - Hidro","Aval - Labirin","Aval - Neuro","Aval - Prior","Aval - Quiro","Aval - Resp","Aval - RPG","Aval - Sacro","Aval - T.O","Aval - Uro","Aval - Prog Orto","Cirurgia","Clínica Geral","Coluna Ativa","Curativo/Medica","Disponível","Drenagem","Drenagem Facial","Experimental","Falta Fisio","Fisio Facial","Fisio T.O","Fisio/Domicílio","Fisioterapia","Geriátrica","Hidroterapia","Início plano","Labiríntica","Limpeza de pele","Massagem","Neurológica","P Musculação Terape","Pilates","Plano Evolução","Prioritário","Prog Longevidade","Quiropraxia","Reav - Hidro","Reav - Neur","Reav - Prior","Reav - Resp","Reav - RPG","Reav - T.O","Reav - Uro","Reavaliação","Reposição","Respiratório","Ret. Autorizado","RPG","Terapia Manual","Travado","Urológica"];
let treatmentCatalogRecords=[];
const defaultProfessionals=[
 {id:'avaliacao',name:'Avaliação',profession:'Avaliação',scheduleGroup:'Avaliações',agendaColumns:4,isDefault:true},
 {id:'vanessa',name:'Dra. Vanessa',profession:'Fisioterapeuta',scheduleGroup:'Cinesio Manhã',agendaColumns:5,isDefault:true},
 {id:'camila',name:'Dra. Camila',profession:'Fisioterapeuta',scheduleGroup:'Cinesio Manhã',agendaColumns:5,isDefault:true},
 {id:'tamires',name:'Dra. Tamires',profession:'Fisioterapeuta',scheduleGroup:'Eletro Manhã',agendaColumns:4,isDefault:true},
 {id:'fernanda',name:'Dra. Fernanda',profession:'Fisioterapeuta',scheduleGroup:'Eletro Manhã',agendaColumns:4,isDefault:true},
 {id:'nadia',name:'Dra. Nadia',profession:'Fisioterapeuta',scheduleGroup:'Eletro Manhã',agendaColumns:4,isDefault:true},
 {id:'mirian',name:'Dra. Mirian',profession:'Fisioterapeuta',scheduleGroup:'Cinesio Tarde',agendaColumns:5,isDefault:true},
 {id:'julliane',name:'Dr.(a) Disponível',profession:'Fisioterapeuta',scheduleGroup:'Cinesio Tarde',agendaColumns:5,isDefault:true},
 {id:'alex',name:'Dr. Alex',profession:'Fisioterapeuta',scheduleGroup:'Eletro Tarde',agendaColumns:4,isDefault:true},
 {id:'larissa',name:'Dr. Alan',profession:'Fisioterapeuta',scheduleGroup:'Eletro Tarde',agendaColumns:4,isDefault:true},
 {id:'marcia',name:'Dra. Marcia',profession:'Fisioterapeuta',scheduleGroup:'Eletro Tarde',agendaColumns:4,isDefault:true},
 {id:'acupuntura',name:'ACUPUNTURA',profession:'Acupuntura',scheduleGroup:'Acupuntura',agendaColumns:4,isDefault:true},
 {id:'rpg-vanessa',name:'Vanessa',profession:'RPG',scheduleGroup:'RPG',agendaColumns:4,isDefault:true},
 {id:'rpg-daniele-gaeta',name:'Daniele Gaeta',profession:'RPG',scheduleGroup:'RPG',agendaColumns:4,isDefault:true},
 {id:'rpg-ilca',name:'Ilca',profession:'RPG',scheduleGroup:'RPG',agendaColumns:4,isDefault:true},
 {id:'rpg-ivanira',name:'Ivanira',profession:'RPG',scheduleGroup:'RPG',agendaColumns:4,isDefault:true},
 {id:'hidro-marcos',name:'Marcos',profession:'Hidroterapia',scheduleGroup:'Hidroterapia',agendaColumns:4,isDefault:true},
 {id:'pilates-taiane',name:'Taiane',profession:'Pilates',scheduleGroup:'Pilates',agendaColumns:4,isDefault:true},
 {id:'pilates-fernanda',name:'Fernanda Pilates',profession:'Pilates',scheduleGroup:'Pilates',agendaColumns:4,isDefault:true},
 {id:'pilates-vanessa',name:'Vanessa Pilates',profession:'Pilates',scheduleGroup:'Pilates',agendaColumns:4,isDefault:true},
 {id:'uro-gabrielle',name:'Gabrielle',profession:'Uro-Ginecológica',scheduleGroup:'Uro-Ginecológica',agendaColumns:4,isDefault:true},
 {id:'uro-caroline',name:'Caroline',profession:'Uro-Ginecológica',scheduleGroup:'Uro-Ginecológica',agendaColumns:4,isDefault:true},
 {id:'cirurgia',name:'Cirurgia',profession:'Cirurgia',scheduleGroup:'Cirurgia',agendaColumns:4,isDefault:true},
 {id:'longevidade-elaine',name:'Elaine',profession:'Programa Longevidade',scheduleGroup:'Programa Longevidade',agendaColumns:4,isDefault:true},
 {id:'to-priscila',name:'Priscila',profession:'Terapia Ocupacional',scheduleGroup:'Terapia Ocupacional',agendaColumns:4,isDefault:true},
 {id:'quiropraxia-ruan',name:'Ruan',profession:'Quiropraxia',scheduleGroup:'Quiropraxia',agendaColumns:4,isDefault:true}
];
const professionalNameAliases={
 'Dra. Julliane':'Dr.(a) Disponível',
 'Dra. Larissa':'Dr. Alan'
};
function currentProfessionalName(name){return professionalNameAliases[name]||name}
function professionalStoredNames(name){
 const legacy=Object.entries(professionalNameAliases).filter(([,current])=>current===name).map(([old])=>old);
 const previous=therapists.find(person=>person.name===name)?.previousNames||[];
 return [...new Set([name,...legacy,...previous,...previous.flatMap(old=>Object.keys(professionalNameAliases).filter(key=>professionalNameAliases[key]===old))])]
}
let selectedDate=new Date();
let calendarMonth=new Date(selectedDate.getFullYear(),selectedDate.getMonth(),1);
const agendaSlots={manha:['08:00','08:40','09:20','10:00','10:40','11:20'],tarde:['13:00','13:40','14:20','15:00','15:40','16:20','17:00','17:40','18:20']};
const roles=['Profissional','Admin','Financeiro','Gerente','Atendente','Fisioterapeuta','Médico','Enfermagem','Técnico'];
const colors={aguardando:'#c88313',confeccao:'#377ea7',pronto:'#2f8a68',entregue:'#6d7d86'};
const labels={aguardando:'Aguardando',confeccao:'Em confecção',pronto:'Pronto',entregue:'Entregue'};
const lists={aguardando:document.querySelector('#waitingList'),confeccao:document.querySelector('#draftList'),pronto:document.querySelector('#readyList'),entregue:document.querySelector('#deliveredList')};
const filters={search:document.querySelector('#searchInput'),therapist:document.querySelector('#therapistFilter'),agreement:document.querySelector('#agreementFilter')};
const agreementOptions=[
 'ABET','AFRESP','AMIL','AMIL FISIOFIT','APATEJ (ASS. PAULISTA DOS TÉCNICOS JUDICIÁRIOS)','APEOESP',
 'BRADESCO FISIOTERAPIA','BRADESCO SAÚDE - OPERADOR','BRADESCO TRAUMATO-ORTOPEDIA','CAASP','CAIXA SEGUROS SAÚDE',
 'CAREPLUS','CASSI','CLASSES LABORIOSAS','CLUBE DE DESCONTO ANCHIETA','CRUZ AZUL','DIX AMICO','DONA SAÚDE','DPVAT',
 'FISIOFIT/IAMSPE','GAMA SAÚDE','GOLDEN CROSS','GOLDEN LIFE SAÚDE','IAMSPE','IMASF','IMESC','ITAÚ SAÚDE',
 'MAPFRE SAÚDE','MEDIAL SAÚDE','MEDISERVICE','MEDLINE ASSISTÊNCIA MÉDICA','MULTICARE','NIPOMED','NOTREDAME INTERMÉDICA',
 'OMINT',{value:'Particular',label:'PARTICULAR'},'PARTICULAR CONVÊNIO','PARTICULAR IAMSPE','PLASMMET','PLENA ASSISTENCIAL',
 'PORTO SEGURO','POSTAL SAÚDE','PREV SAÚDE','PRODESP','SABESP','SANTA AMÁLIA','SAÚDE ABAS JUSTIÇA DO TRABALHO',
 'SAÚDE CAIXA','SEGURO SAÚDE - CAT','SEPACO','SEPACO FISIO','SERMA ASSISTÊNCIA MÉDICA','SERPRO','SOMPO SAÚDE',
 'STARMED','SUL AMÉRICA','TEMPO SAÚDE','UNIMED CNU','VALE SAÚDE SEMPRE','VRSAÚDE','VERITAS INSURANCE BPO','VIVEST',
 {value:'Outros',label:'OUTROS'}
];
function fillAgreementSelect(select,placeholder){
 if(!select)return;
 const previous=select.value;select.innerHTML='';
 const empty=document.createElement('option');empty.value='';empty.textContent=placeholder;select.append(empty);
 agreementOptions.forEach(item=>{const option=document.createElement('option');option.value=typeof item==='string'?item:item.value;option.textContent=typeof item==='string'?item:item.label;select.append(option)});
 if([...select.options].some(option=>option.value===previous))select.value=previous;
}
function fillAgreementDatalist(list){
 if(!list)return;
 list.innerHTML='';agreementOptions.forEach(item=>{const option=document.createElement('option');option.value=typeof item==='string'?item:item.value;option.label=typeof item==='string'?item:item.label;list.append(option)});
}
fillAgreementSelect(document.querySelector('#agreementFilter'),'Todos');
fillAgreementDatalist(document.querySelector('#patientAgreementOptions'));
fillAgreementSelect(document.querySelector('#appointmentForm select[name="agreement"]'),'Selecione');

const professionOptions=[
 'Administrador(a)','Advogado(a)','Analista administrativo','Analista de sistemas','Arquiteto(a)','Assistente administrativo',
 'Atendente','Autônomo(a)','Auxiliar administrativo','Auxiliar de enfermagem','Bancário(a)','Cabeleireiro(a)','Comerciante',
 'Contador(a)','Costureiro(a)','Cozinheiro(a)','Cuidador(a)','Dentista','Desempregado(a)','Designer','Diarista','Doméstico(a)',
 'Eletricista','Empresário(a)','Enfermeiro(a)','Engenheiro(a)','Estudante','Farmacêutico(a)','Fisioterapeuta','Funcionário(a) público(a)',
 'Gerente','Jornalista','Maqueiro(a)','Mecânico(a)','Médico(a)','Motorista','Nutricionista','Operador(a) de máquinas',
 'Pedreiro(a)','Professor(a)','Psicólogo(a)','Recepcionista','Representante comercial','Secretário(a)','Segurança','Técnico(a) de enfermagem',
 'Técnico(a) em informática','Terapeuta ocupacional','Vendedor(a)','Aposentado(a)','Do lar','Outra'
];
function normalizedLookup(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
const professionSearch=document.querySelector('#patientProfessionSearch');
const professionDropdown=document.querySelector('#patientProfessionDropdown');
function hideProfessionDropdown(){if(!professionDropdown)return;professionDropdown.hidden=true;professionSearch?.setAttribute('aria-expanded','false')}
function renderProfessionDropdown(){
 if(!professionSearch||!professionDropdown)return;
 const term=normalizedLookup(professionSearch.value);const matches=professionOptions.filter(value=>!term||normalizedLookup(value).includes(term));
 professionDropdown.innerHTML='';
 if(!matches.length){const empty=document.createElement('p');empty.textContent='Nenhuma profissão encontrada.';professionDropdown.append(empty)}
 else matches.forEach(value=>{const button=document.createElement('button');button.type='button';button.role='option';button.textContent=value;button.addEventListener('mousedown',event=>event.preventDefault());button.addEventListener('click',()=>{professionSearch.value=value;hideProfessionDropdown()});professionDropdown.append(button)});
 professionDropdown.hidden=false;professionSearch.setAttribute('aria-expanded','true')
}
professionSearch?.addEventListener('focus',renderProfessionDropdown);
professionSearch?.addEventListener('click',renderProfessionDropdown);
professionSearch?.addEventListener('input',renderProfessionDropdown);
professionSearch?.addEventListener('keydown',event=>{if(event.key==='Escape')hideProfessionDropdown()});
document.addEventListener('click',event=>{if(!event.target.closest('.patient-profession-picker'))hideProfessionDropdown()});

const agreementSearch=document.querySelector('#patientAgreementSearch');
const agreementDropdown=document.querySelector('#patientAgreementDropdown');
function agreementValues(){return agreementOptions.map(item=>({value:typeof item==='string'?item:item.value,label:typeof item==='string'?item:item.label}))}
function hideAgreementDropdown(){if(!agreementDropdown)return;agreementDropdown.hidden=true;agreementSearch?.setAttribute('aria-expanded','false')}
function renderAgreementDropdown(){
 if(!agreementSearch||!agreementDropdown)return;
 const term=normalizedLookup(agreementSearch.value);const matches=agreementValues().filter(item=>!term||normalizedLookup(item.label).includes(term)||normalizedLookup(item.value).includes(term));
 agreementDropdown.innerHTML='';
 if(!matches.length){const empty=document.createElement('p');empty.textContent='Nenhum convênio encontrado.';agreementDropdown.append(empty)}
 else matches.forEach(item=>{const button=document.createElement('button');button.type='button';button.role='option';button.textContent=item.label;button.dataset.value=item.value;button.addEventListener('mousedown',event=>event.preventDefault());button.addEventListener('click',()=>{agreementSearch.value=item.value;agreementSearch.dataset.defaultParticular='false';agreementSearch.dispatchEvent(new Event('input',{bubbles:true}));hideAgreementDropdown();syncPatientInsuranceCard()});agreementDropdown.append(button)});
 agreementDropdown.hidden=false;agreementSearch.setAttribute('aria-expanded','true')
}
function openAgreementDropdown(){
 if(agreementSearch?.dataset.defaultParticular==='true'&&normalizedLookup(agreementSearch.value)==='particular'){
  agreementSearch.value='';agreementSearch.dataset.defaultParticular='false';syncPatientInsuranceCard()
 }
 renderAgreementDropdown()
}
agreementSearch?.addEventListener('focus',openAgreementDropdown);
agreementSearch?.addEventListener('click',openAgreementDropdown);
agreementSearch?.addEventListener('input',renderAgreementDropdown);
agreementSearch?.addEventListener('keydown',event=>{if(event.key==='Escape')hideAgreementDropdown()});
document.addEventListener('click',event=>{if(!event.target.closest('.patient-agreement-picker'))hideAgreementDropdown()});

let cepLookupController=null;
function maskCep(value){const digits=String(value||'').replace(/\D/g,'').slice(0,8);return digits.length>5?digits.slice(0,5)+'-'+digits.slice(5):digits}
function setCepStatus(message,state=''){const status=document.querySelector('#patientCepStatus');if(!status)return;status.textContent=message;status.dataset.state=state}
function googleComponent(components,...types){const item=(components||[]).find(component=>types.some(type=>component.types?.includes(type)));return item?.long_name||''}
async function lookupCepWithGoogle(cep,signal){
 const endpoint='https://maps.googleapis.com/maps/api/geocode/json?components=postal_code:'+encodeURIComponent(cep)+'|country:BR&language=pt-BR&key='+encodeURIComponent(firebaseConfig.apiKey);
 const response=await fetch(endpoint,{signal});if(!response.ok)throw new Error('google-http');
 const payload=await response.json();if(payload.status!=='OK'||!payload.results?.length)throw new Error('google-unavailable');
 const components=payload.results[0].address_components||[];
 return{
  address:googleComponent(components,'route'),
  district:googleComponent(components,'sublocality_level_1','sublocality','neighborhood'),
  city:googleComponent(components,'administrative_area_level_2','locality')
 }
}
async function lookupCepWithViaCep(cep,signal){
 const response=await fetch('https://viacep.com.br/ws/'+encodeURIComponent(cep)+'/json/',{signal});if(!response.ok)throw new Error('cep-http');
 const payload=await response.json();if(payload.erro)throw new Error('cep-not-found');
 return{address:payload.logradouro||'',district:payload.bairro||'',city:payload.localidade||''}
}
async function lookupPatientCep(){
 const cepField=patientRegistrationForm.elements.zipCode;const cep=String(cepField.value||'').replace(/\D/g,'');
 if(cep.length!==8){setCepStatus('Digite os 8 números do CEP.','warning');return}
 cepLookupController?.abort();cepLookupController=new AbortController();const signal=cepLookupController.signal;
 setCepStatus('Pesquisando endereço…','loading');
 try{
  let address;
  try{address=await lookupCepWithGoogle(cep,signal)}catch(error){if(error.name==='AbortError')throw error;address=await lookupCepWithViaCep(cep,signal)}
  patientRegistrationForm.elements.address.value=address.address||'';
  patientRegistrationForm.elements.district.value=address.district||'';
  patientRegistrationForm.elements.city.value=address.city||'';
  setCepStatus('Endereço preenchido. Você pode editar os campos.','success');
  if(!address.address)patientRegistrationForm.elements.address.focus()
 }catch(error){
  if(error.name==='AbortError')return;
  console.error(error);setCepStatus('CEP não localizado. Preencha o endereço manualmente.','error');showToast('Não foi possível localizar esse CEP. Os campos continuam disponíveis para preenchimento manual.','warning',5200)
 }
}
const patientCepField=document.querySelector('#patientRegistrationForm [name="zipCode"]');
let cepLookupTimer=null;
patientCepField?.addEventListener('input',event=>{event.target.value=maskCep(event.target.value);setCepStatus('');clearTimeout(cepLookupTimer);if(event.target.value.replace(/\D/g,'').length===8)cepLookupTimer=setTimeout(lookupPatientCep,450)});
patientCepField?.addEventListener('blur',()=>{if(patientCepField.value.replace(/\D/g,'').length===8&&!patientRegistrationForm.elements.city.value)lookupPatientCep()});
document.querySelector('#lookupPatientCep')?.addEventListener('click',lookupPatientCep);


const REPORT_REMINDER_INTERVAL=30*60*1000;
const REPORT_REMINDER_ENABLED_KEY='apflow.reportRemindersEnabled';
const REPORT_REMINDER_LAST_KEY='apflow.reportReminderLastAt';
function canReceiveReportReminders(){const role=normalizedRole();return currentUserIsAdmin||role==='fisioterapeuta'||role==='medico'}
function pendingClinicalReports(){return reports.filter(report=>report.status==='aguardando'||report.status==='confeccao')}
function reportRemindersEnabled(){return localStorage.getItem(REPORT_REMINDER_ENABLED_KEY)==='true'&&typeof Notification!=='undefined'&&Notification.permission==='granted'}
function updateReportReminderButton(){
 const button=document.querySelector('#reportReminderButton');if(!button)return;
 const allowed=canReceiveReportReminders();button.hidden=!allowed;
 const enabled=reportRemindersEnabled();button.classList.toggle('active',enabled);
 button.textContent=enabled?'🔔':'🔕';button.title=enabled?'Lembretes de relatórios ativados':'Ativar lembretes de relatórios';
 button.setAttribute('aria-label',button.title)
}
function showReportDesktopNotification(force=false){
 if(!canReceiveReportReminders()||!reportRemindersEnabled())return;
 const pending=pendingClinicalReports();if(!pending.length)return;
 const now=Date.now();const last=Number(localStorage.getItem(REPORT_REMINDER_LAST_KEY)||0);
 if(!force&&now-last<REPORT_REMINDER_INTERVAL)return;
 const waiting=pending.filter(report=>report.status==='aguardando').length;
 const drafting=pending.filter(report=>report.status==='confeccao').length;
 const parts=[];if(waiting)parts.push(`${waiting} aguardando início`);if(drafting)parts.push(`${drafting} em confecção`);
 const notification=new Notification('APFlow • Relatórios pendentes',{
  body:`Há ${pending.length} ${pending.length===1?'relatório pendente':'relatórios pendentes'}: ${parts.join(' e ')}.`,
  icon:new URL('assets/apflow-app-icon.svg',location.href).href,
  badge:new URL('assets/apflow-app-icon.svg',location.href).href,
  tag:'apflow-report-reminder',
  renotify:true
 });
 notification.onclick=()=>{window.focus();switchPage('relatorio');notification.close()};
 localStorage.setItem(REPORT_REMINDER_LAST_KEY,String(now))
}
function startReportReminderSchedule(){
 if(reportReminderTimer)clearInterval(reportReminderTimer);
 reportReminderTimer=setInterval(()=>showReportDesktopNotification(false),REPORT_REMINDER_INTERVAL);
 updateReportReminderButton();
 setTimeout(()=>showReportDesktopNotification(false),8000)
}
async function toggleReportReminders(){
 const button=document.querySelector('#reportReminderButton');
 if(typeof Notification==='undefined'){showToast('Este navegador não oferece notificações do sistema.','warning');return}
 if(reportRemindersEnabled()){
  localStorage.setItem(REPORT_REMINDER_ENABLED_KEY,'false');updateReportReminderButton();showToast('Lembretes de relatórios desativados.');return
 }
 let permission=Notification.permission;
 if(permission!=='granted')permission=await Notification.requestPermission();
 if(permission!=='granted'){localStorage.setItem(REPORT_REMINDER_ENABLED_KEY,'false');updateReportReminderButton();showToast('Permissão de notificações bloqueada. Libere as notificações do APFlow nas configurações do Chrome.','warning',7000);return}
 localStorage.setItem(REPORT_REMINDER_ENABLED_KEY,'true');localStorage.setItem(REPORT_REMINDER_LAST_KEY,'0');updateReportReminderButton();showToast('Lembretes ativados. O APFlow avisará a cada 30 minutos enquanto estiver aberto.','success',6500);showReportDesktopNotification(true)
}
document.querySelector('#reportReminderButton')?.addEventListener('click',toggleReportReminders);


function render(){
 const normalize=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const suggestions=document.querySelector('#reportProfessionalOptions');
 if(suggestions){suggestions.replaceChildren(...[...new Set([...therapists.map(professionalDisplayName),...reports.map(r=>currentProfessionalName(r.therapist))].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR')).map(name=>new Option(name,name)))}
 const professionalSearch=new Map([...document.querySelectorAll('[data-report-professional]')].map(input=>[input.dataset.reportProfessional,normalize(input.value)]));
 Object.values(lists).forEach(list=>list.innerHTML='');
 const term=filters.search.value.trim().toLowerCase();const compactTerm=term.replace(/\D/g,'');
 const visible=reports.filter(r=>{const birthBr=r.birthDate?r.birthDate.split('-').reverse().join('/'):'';const textFields=[r.patient,r.code,r.birthDate,birthBr,r.phone,r.cpf,r.rg,r.insuranceCard].filter(Boolean).map(value=>String(value).toLowerCase());const textMatch=!term||textFields.some(value=>value.includes(term));const digitMatch=compactTerm&&textFields.some(value=>value.replace(/\D/g,'').includes(compactTerm));return [r.therapist,currentProfessionalName(r.therapist),therapists.find(p=>professionalStoredNames(p.name).includes(r.therapist))?.name,professionalDisplayName(therapists.find(p=>professionalStoredNames(p.name).includes(r.therapist)))].some(name=>normalize(name).includes(professionalSearch.get(r.status)||''))&&(textMatch||digitMatch)&&(!filters.therapist.value||r.therapist===filters.therapist.value)&&(!filters.agreement.value||r.agreement===filters.agreement.value)});
 visible.filter(r=>lists[r.status]).forEach(r=>{
   const card=document.createElement('article'); card.className='report-card'; card.style.setProperty('--accent',colors[r.status]);
   card.innerHTML=`<div class="card-top"><div><h3>${r.patient}</h3><span class="code">Nº ${r.code}</span></div><span class="due ${r.due<='18/09/2026'?'urgent':''}">${r.due}</span></div><p>${r.agreement} • ${r.purpose}</p><div class="card-footer"><span class="badge">${labels[r.status]}</span><span class="therapist">${r.therapist}</span></div>`;
   const patientTitle=card.querySelector('h3');if(patientTitle)patientTitle.title=r.patient||'';
   card.tabIndex=0;card.setAttribute('role','button');
   const openReport=()=>{if(r.status==='pronto'||r.status==='entregue')openClinicalPreview(r);else if(canEditClinicalReport()||(r.status==='aguardando'&&canCreateReportRequest()))openClinicalEditor(r);else showToast('Somente Admin, fisioterapeuta ou médico pode editar este relatório.')};
   card.addEventListener('click',openReport);card.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openReport()}});if(r.status==='entregue'&&canEditClinicalReport(r)){
    const edit=document.createElement('button');edit.type='button';edit.className='secondary';edit.textContent='Editar relatório';
    edit.addEventListener('keydown',event=>event.stopPropagation());
    edit.addEventListener('click',event=>{event.stopPropagation();showClinicalEditor(r)});card.append(edit);
   }lists[r.status].append(card);
 });
 document.querySelectorAll('.lane').forEach(lane=>lane.querySelector('.lane-count').textContent=visible.filter(r=>r.status===lane.dataset.status).length);
 ['aguardando','confeccao','pronto','entregue'].forEach((s,i)=>document.querySelectorAll('.metric strong')[i].textContent=visible.filter(r=>r.status===s).length);
 Object.entries(lists).forEach(([status,list])=>{if(!visible.some(r=>r.status===status))list.innerHTML='<p class="empty-state">Nenhum relatório nesta etapa.</p>'});
 document.querySelector('#footerSummary').textContent=`${reports.length} registros • ${reports.filter(r=>r.status==='aguardando').length} aguardando • ${reports.filter(r=>r.status==='pronto').length} prontos`;
 const homePending=document.querySelector('#homePending');if(homePending)homePending.textContent=reports.filter(r=>r.status==='aguardando').length;
 renderTherapistCounts();
}

function canOpenPatientEvolution(appointment){
 const role=normalizedRole();
 return Boolean(appointment?.patient&&!appointment.locked&&!appointment.cancelled&&((currentUserIsAdmin&&adminFunctionsEnabled)||['medico','fisioterapeuta'].includes(role)||(role==='profissional'&&currentIndividualProfile?.activated===true&&individualProfessionalNames(currentIndividualProfile).includes(appointment.professional))));
}
async function showPatientEvolution(appointment){
 if(!canOpenPatientEvolution(appointment)){showToast('A ficha de evolução está disponível ao médico ou fisioterapeuta responsável.');return}
 const user=auth.currentUser;if(!user)return;
 const demo=individualDemoSession?.uid===user.uid&&isIndividualDemoProfile(currentIndividualProfile)&&appointment.demo===true&&individualDemoSession.appointments.some(item=>item.id===appointment.id&&item.demo===true);
 if(isIndividualDemoProfile(currentIndividualProfile)&&!demo){showToast('Paciente fora da demonstração.');return}
 const session=demo?individualDemoSession:null;
 const authorName=currentIndividualProfile?.name||currentIndividualProfile?.professionalName||user.displayName||document.querySelector('.user-area strong')?.textContent||appointment.professional;
 await openPatientEvolution(appointment,{
  uid:user.uid,demo,appointmentActions:session?()=>openIndividualDemoAppointment(session,appointment.date,appointment.time,Number(appointment.column)):null,confirm:message=>confirm(message),toast:showToast,
  load:async key=>{
   if(session)return (session.evolutions||[]).filter(item=>item.patientKey===key);
   const reference=collection(db,'evolucoesPacientes',key,'registros');
   if(normalizedRole()!=='profissional'){const snapshot=await getDocs(reference);return snapshot.docs.map(item=>({id:item.id,...item.data()}))}
   const names=individualProfessionalNames(currentIndividualProfile),rows=[];
   for(let i=0;i<names.length;i+=10){const chunk=names.slice(i,i+10),snapshot=await getDocs(query(reference,where('professional',chunk.length===1?'==':'in',chunk.length===1?chunk[0]:chunk)));snapshot.docs.forEach(item=>rows.push({id:item.id,...item.data()}))}
   return rows;
  },
  save:async data=>{
   if(auth.currentUser?.uid!==user.uid||!canOpenPatientEvolution(appointment))throw new Error('Sessão encerrada.');
   const entry={...data,authorUid:user.uid,authorName:String(authorName).slice(0,200)};
   if(session){entry.id='apflow-demo-evolution-'+crypto.randomUUID();entry.createdAt=new Date().toISOString();entry.demo=true;session.evolutions??=[];session.evolutions.push(entry);session.notify();return entry}
   const reference=await addDoc(collection(db,'evolucoesPacientes',data.patientKey,'registros'),{...entry,painDetails:JSON.stringify(entry.painDetails||{}),createdAt:serverTimestamp()});
   return {...entry,id:reference.id,createdAt:new Date().toISOString()};
  }
 });
}

function normalizedRole(){return String(currentUserRole||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
function canEditClinicalReport(report=activeClinicalReport||pendingClinicalStart){const role=normalizedRole();return(currentUserIsAdmin&&adminFunctionsEnabled)||role==='fisioterapeuta'||role==='medico'||(role==='profissional'&&currentIndividualProfile?.activated===true&&individualProfessionalNames(currentIndividualProfile).includes(report?.therapist))}
function canCreateReportRequest(){return['admin','gerente','atendente'].includes(normalizedRole())}
function applyReportRolePermissions(){
 const allowed=canCreateReportRequest();
 document.querySelectorAll('#newRequest,#newRequestTop').forEach(button=>{button.hidden=!allowed;button.disabled=!allowed});
}
function localDateValue(date=new Date()){const offset=date.getTimezoneOffset();return new Date(date.getTime()-offset*60000).toISOString().slice(0,10)}
function reportBrDate(value){if(!value)return'';const parts=String(value).slice(0,10).split('-');return parts.length===3?`${parts[2]}/${parts[1]}/${parts[0]}`:value}
function updateClinicalEvolutionSummary(){
 const form=document.querySelector('#clinicalReportForm');if(!form)return;
 const set=(selector,value,fallback)=>{const element=document.querySelector(selector);if(element)element.textContent=String(value||'').trim()||fallback};
 set('#editorPreviewPatient',form.elements.patient?.value,'<nome>');
 set('#editorPreviewHd',form.elements.hd?.value,'<hd>');
 set('#editorPreviewClinicalItem',form.elements.clinicalItem?.value,'<quadro_clinico>');
 set('#editorPreviewEva',form.elements.eva?.value,'<eva>');
 set('#editorPreviewProtocol',form.elements.treatmentProtocol?.value,'<protocolo>');
 set('#editorPreviewEvolution',form.elements.evolution?.value,'<evolucao>');
 set('#editorPreviewSessions',form.elements.sessionCount?.value,'<numero_sessoes>');
 set('#editorPreviewStart',reportBrDate(form.elements.sessionStart?.value),'<data_inicio>');
 set('#editorPreviewEnd',reportBrDate(form.elements.sessionEnd?.value),'<data_final>');
}
function updateClinicalFinalizeState(){
 const form=document.querySelector('#clinicalReportForm');
 updateClinicalEvolutionSummary();
 const required=['patient','hd','clinicalItem','eva','treatmentProtocol','sessionCount','sessionStart','sessionEnd','evolution','reportDate'];
 document.querySelector('#finalizeClinicalReport').disabled=!required.every(name=>String(form.elements[name]?.value||'').trim());
}
function showClinicalEditor(report){
 if(!canEditClinicalReport(report)){showToast('Este relatório não está autorizado para edição.');return;}
 activeClinicalReport={...report};const form=document.querySelector('#clinicalReportForm');form.reset();
 const correcting=report.status==='entregue';
 document.querySelector('#clinicalEditorHeading').textContent=correcting?'Corrigir relatório entregue':'Editor clínico';
 document.querySelector('#saveClinicalDraft').hidden=correcting;
 document.querySelector('#finalizeClinicalReport').textContent=correcting?'Salvar correção':'Finalizar relatório';
 document.querySelector('#openClinicalSuggestions').hidden=normalizedRole()==='profissional';
 form.elements.reportId.value=report.id;form.elements.patient.value=report.patient||'';form.elements.hd.value=report.hd||'';
 form.elements.clinicalItem.value=report.clinicalItem||report.clinicalText||'';form.elements.eva.value=report.eva??'';
 form.elements.treatmentProtocol.value=report.treatmentProtocol||'';form.elements.sessionCount.value=report.sessionCount||'';
 form.elements.sessionStart.value=report.sessionStart||'';form.elements.sessionEnd.value=report.sessionEnd||'';
 form.elements.evolution.value=report.evolution||'';form.elements.reportDate.value=report.reportDate||localDateValue();
 document.querySelector('#clinicalEditorPatientMeta').textContent=`Código: ${report.code||'—'} • ${report.agreement||'Convênio não informado'} • Responsável: ${report.therapist||'—'}`;updateClinicalFinalizeState();
 document.querySelector('#clinicalReportDialog').showModal();document.querySelector('#clinicalEditorHeading')?.focus()
}
function openClinicalEditor(report){
 if(!canEditClinicalReport(report)&&!(report.status==='aguardando'&&canCreateReportRequest())){showToast('Somente Admin, fisioterapeuta ou médico pode editar este relatório.');return}
 if(report.status==='aguardando'){
  document.querySelector('#cancelRequest').hidden=normalizedRole()==='profissional';
  pendingClinicalStart={...report};
  document.querySelector('#confirmClinicalStart').hidden=!canEditClinicalReport(report);
  document.querySelector('#clinicalStartSummary').innerHTML=`<strong>${report.patient||'Paciente'}</strong><span>${report.purpose||'Relatório clínico'} • Responsável: ${report.therapist||'—'}</span>`;
  document.querySelector('#clinicalStartDialog').showModal();
  return;
 }
 showClinicalEditor(report)
}

function fillClinicalPreview(report){
 document.querySelector('#clinicalDocumentPatient').textContent=report.patient||'Paciente';
 document.querySelector('#clinicalDocumentHd').textContent=report.hd||'Não informado';
 document.querySelector('#clinicalDocumentClinicalItem').textContent=report.clinicalItem||report.clinicalText||'Não informado';
 document.querySelector('#clinicalDocumentEva').textContent=report.eva||'—';
 document.querySelector('#clinicalDocumentProtocol').textContent=report.treatmentProtocol||'Não informado';
 document.querySelector('#clinicalDocumentSessions').textContent=report.sessionCount||'—';
 document.querySelector('#clinicalDocumentSessionStart').textContent=reportBrDate(report.sessionStart)||'—';
 document.querySelector('#clinicalDocumentSessionEnd').textContent=reportBrDate(report.sessionEnd)||'—';
 const evolution=String(report.evolution||'').trim().replace(/[.\s]+$/,'');document.querySelector('#clinicalDocumentEvolution').textContent=evolution||'Não informado';
 document.querySelector('#clinicalDocumentDate').textContent=reportBrDate(report.reportDate)||report.finalizedDate||new Intl.DateTimeFormat('pt-BR').format(new Date());
}
function openClinicalPreview(report){
 activeClinicalReport={...report};fillClinicalPreview(report);document.querySelector('.clinical-document').dataset.demo=String(Boolean(findIndividualDemoReport(report.id)));const delivered=report.status==='entregue';const deliveryButton=document.querySelector('#markClinicalDelivered');deliveryButton.hidden=!delivered&&(report.status!=='pronto'||(normalizedRole()==='profissional'&&!findIndividualDemoReport(report.id)));deliveryButton.disabled=delivered;document.querySelector('#editDeliveredClinicalReport').hidden=!['pronto','entregue'].includes(report.status)||!canEditClinicalReport(report);document.querySelector('#archiveClinicalReport').hidden=!delivered||(normalizedRole()==='profissional'&&!findIndividualDemoReport(report.id));document.querySelector('#deleteClinicalReport').hidden=!delivered||!currentUserIsAdmin;document.querySelector('#clinicalPreviewDialog').showModal()
}
async function updateReportDelivery(action){
 if(!activeClinicalReport?.id)return;const id=activeClinicalReport.id;
 if(findIndividualDemoReport(id)){
  if(action==='delete')return;
  updateIndividualDemoReport(id,action==='archive'?{status:'arquivado',archivedAt:serverTimestamp(),archivedBy:auth.currentUser.uid}:{status:'entregue',deliveredAt:serverTimestamp(),deliveredBy:auth.currentUser.uid});
  document.querySelector('#clinicalPreviewDialog').close();activeClinicalReport=null;showToast('Demonstração atualizada.');return;
 }
 if(action==='delete'){if(!currentUserIsAdmin){showToast('Somente o administrador pode excluir relatórios.');return}if(!confirm(`Excluir definitivamente o relatório de ${activeClinicalReport.patient}? Esta ação não pode ser desfeita.`))return}
 const button=action==='delivered'?document.querySelector('#markClinicalDelivered'):action==='archive'?document.querySelector('#archiveClinicalReport'):document.querySelector('#deleteClinicalReport');button.disabled=true;
 try{
  if(action==='delete'){
   try{await deleteDoc(doc(db,'relatorios',id))}
   catch(deleteError){
    if(deleteError?.code!=='permission-denied')throw deleteError;
    await updateDoc(doc(db,'relatorios',id),{status:'excluido',deletedAt:serverTimestamp(),deletedBy:auth.currentUser?.uid||'',updatedAt:serverTimestamp()})
   }
   reports=reports.filter(report=>report.id!==id);render();showToast('Relatório excluído.')
  }
  else if(action==='archive'){await updateDoc(doc(db,'relatorios',id),{status:'arquivado',archivedAt:serverTimestamp(),archivedBy:auth.currentUser?.uid||'',updatedAt:serverTimestamp()});showToast('Relatório arquivado.')}
  else{await updateDoc(doc(db,'relatorios',id),{status:'entregue',deliveredAt:serverTimestamp(),deliveredBy:auth.currentUser?.uid||'',updatedAt:serverTimestamp()});showToast('Entrega registrada.')}
  document.querySelector('#clinicalPreviewDialog').close();activeClinicalReport=null
 }catch(error){console.error(error);showToast('Não foi possível concluir a ação.')}finally{button.disabled=false}
}
async function saveClinicalReport(finalize){
 const form=document.querySelector('#clinicalReportForm');const id=form.elements.reportId.value;if(!id||activeClinicalReport?.id!==id||!canEditClinicalReport(activeClinicalReport))return;
 const correcting=activeClinicalReport.status==='entregue';
 if(correcting&&!finalize)return;
 const payload={
  hd:form.elements.hd.value.trim(),clinicalItem:form.elements.clinicalItem.value.trim(),clinicalText:form.elements.clinicalItem.value.trim(),
  eva:form.elements.eva.value,treatmentProtocol:form.elements.treatmentProtocol.value,sessionCount:Number(form.elements.sessionCount.value),
  sessionStart:form.elements.sessionStart.value,sessionEnd:form.elements.sessionEnd.value,evolution:form.elements.evolution.value.trim(),reportDate:form.elements.reportDate.value,
  status:correcting?'entregue':finalize?'pronto':'confeccao',updatedAt:serverTimestamp(),editedBy:auth.currentUser?.uid||''
 };
 if(finalize&&document.querySelector('#finalizeClinicalReport').disabled){showToast('Preencha todos os campos do relatório para finalizar.');return}
 if(payload.sessionStart&&payload.sessionEnd&&payload.sessionEnd<payload.sessionStart){showToast('A data final das sessões não pode ser anterior à data inicial.');return}
 const button=finalize?document.querySelector('#finalizeClinicalReport'):document.querySelector('#saveClinicalDraft');button.disabled=true;const original=button.textContent;button.textContent=finalize?'Finalizando...':'Salvando...';
 try{
  if(finalize&&!correcting){payload.finalizedAt=serverTimestamp();payload.finalizedDate=new Intl.DateTimeFormat('pt-BR').format(new Date());payload.finalizedByName=auth.currentUser?.displayName||activeClinicalReport?.therapist||'Profissional responsável'}
  if(findIndividualDemoReport(id)){
   const latest=findIndividualDemoReport(id);
   if(latest.status!==activeClinicalReport.status)throw new Error('O relatório foi alterado. Atualize a lista antes de salvar.');
   if(correcting){payload.correctedAt=serverTimestamp();payload.correctedBy=auth.currentUser.uid;payload.correctionCount=Number(latest.correctionCount||0)+1}
   updateIndividualDemoReport(id,payload);
  }else await runTransaction(db,async transaction=>{
   const reference=doc(db,'relatorios',id),snapshot=await transaction.get(reference),latest=snapshot.data();
   if(!latest||latest.status!==activeClinicalReport.status||latest.therapist!==activeClinicalReport.therapist||(latest.updatedAt?.toMillis&&activeClinicalReport.updatedAt?.toMillis&&latest.updatedAt.toMillis()!==activeClinicalReport.updatedAt.toMillis()))throw new Error('O relatório foi alterado. Atualize a lista antes de salvar.');
   if(correcting){payload.correctedAt=serverTimestamp();payload.correctedBy=auth.currentUser.uid;payload.correctionCount=Number(latest.correctionCount||0)+1}
   transaction.update(reference,payload);
  });
  const updated={...activeClinicalReport,...payload};activeClinicalReport=updated;
  document.querySelector('#clinicalReportDialog').close();
  showToast(correcting?'Correção salva. A entrega original foi preservada.':finalize?'Relatório finalizado e pronto para entrega.':'Rascunho salvo.');
  if(finalize)openClinicalPreview(updated);
 }catch(error){console.error(error);showToast(error.message?.startsWith('O relatório foi alterado')?error.message:'Não foi possível salvar o relatório. Confira sua permissão e tente novamente.')}
 finally{button.disabled=false;button.textContent=original;updateClinicalFinalizeState()}

}

let clinicalSuggestions=[];
let selectedClinicalSuggestion=null;
function renderClinicalSuggestions(){
 const root=document.querySelector('#clinicalSuggestionList');const term=String(document.querySelector('#clinicalSuggestionSearch')?.value||'').trim().toLowerCase();if(!root)return;
 root.innerHTML='';const visible=clinicalSuggestions.filter(item=>!term||String(item.title||'').toLowerCase().includes(term)||String(item.message||'').toLowerCase().includes(term));
 if(!visible.length){const empty=document.createElement('p');empty.className='empty-state';empty.textContent=clinicalSuggestions.length?'Nenhuma sugestão encontrada.':'Nenhuma sugestão cadastrada. O administrador pode criar a primeira.';root.append(empty);return}
 visible.forEach(item=>{const button=document.createElement('button');button.type='button';button.className='clinical-suggestion-option';if(selectedClinicalSuggestion?.id===item.id)button.classList.add('active');const title=document.createElement('strong');title.textContent=item.title||'Sugestão sem título';const preview=document.createElement('span');preview.textContent=String(item.message||'').slice(0,120);button.append(title,preview);button.addEventListener('click',()=>selectClinicalSuggestion(item));root.append(button)})
}
function selectClinicalSuggestion(item){
 selectedClinicalSuggestion=item;const preview=document.querySelector('#clinicalSuggestionPreview');preview.querySelector('h3').textContent=item.title||'Sugestão';preview.querySelector('.clinical-suggestion-text').textContent=item.message||'';document.querySelector('#applyClinicalSuggestion').disabled=!String(item.message||'').trim();document.querySelector('#clinicalSuggestionAdminActions').hidden=!(currentUserIsAdmin&&adminFunctionsEnabled);renderClinicalSuggestions()
}
async function openClinicalSuggestions(){
 const dialog=document.querySelector('#clinicalSuggestionDialog');selectedClinicalSuggestion=null;document.querySelector('#clinicalSuggestionSearch').value='';document.querySelector('#clinicalSuggestionForm').hidden=true;document.querySelector('#clinicalSuggestionAdminActions').hidden=true;document.querySelector('#applyClinicalSuggestion').disabled=true;const preview=document.querySelector('#clinicalSuggestionPreview');preview.querySelector('h3').textContent='Selecione uma sugestão';preview.querySelector('.clinical-suggestion-text').textContent='O texto-base aparecerá aqui para conferência.';document.querySelector('#newClinicalSuggestion').hidden=!(currentUserIsAdmin&&adminFunctionsEnabled);dialog.showModal();
 const root=document.querySelector('#clinicalSuggestionList');root.innerHTML='<p class="empty-state">Carregando sugestões...</p>';
 try{const snapshot=await getDocs(query(collection(db,'sugestoesClinicas'),orderBy('title')));clinicalSuggestions=snapshot.docs.map(item=>({id:item.id,...item.data()})).filter(item=>item.active!==false);renderClinicalSuggestions()}
 catch(error){console.error(error);root.innerHTML='<p class="empty-state">Não foi possível carregar as sugestões. Confira as regras do Firebase.</p>'}
}
function closeClinicalSuggestions(){document.querySelector('#clinicalSuggestionDialog').close();selectedClinicalSuggestion=null}
function toggleClinicalSuggestionForm(show,item=null){
 if(show&&!(currentUserIsAdmin&&adminFunctionsEnabled)){showToast('Somente o administrador pode alterar sugestões.','warning');return}
 const form=document.querySelector('#clinicalSuggestionForm');form.hidden=!show;if(show){form.reset();form.elements.suggestionId.value=item?.id||'';form.elements.title.value=item?.title||'';form.elements.message.value=item?.message||'';document.querySelector('#clinicalSuggestionFormTitle').textContent=item?'Editar sugestão':'Criar nova sugestão';form.querySelector('button[type="submit"]').textContent=item?'Salvar alterações':'Salvar sugestão';setTimeout(()=>form.elements.title.focus(),30)}
}
function applySelectedClinicalSuggestion(){
 if(!selectedClinicalSuggestion)return;const evolution=document.querySelector('#clinicalReportForm').elements.evolution;const existing=evolution.value.trim();
 if(existing&&!confirm('O campo Evolução já possui texto. Deseja substituir pelo modelo selecionado?'))return;
 evolution.value=String(selectedClinicalSuggestion.message||'').trim();evolution.dispatchEvent(new Event('input',{bubbles:true}));closeClinicalSuggestions();evolution.focus();showToast('Sugestão inserida. Você pode editar o texto antes de finalizar.','success',5200)
}
async function saveClinicalSuggestion(event){
 event.preventDefault();if(!(currentUserIsAdmin&&adminFunctionsEnabled)){showToast('Somente o administrador pode alterar sugestões.','warning');return}
 const form=event.currentTarget;const suggestionId=form.elements.suggestionId.value;const title=form.elements.title.value.trim();const message=form.elements.message.value.trim();if(!title||!message)return;
 const button=form.querySelector('button[type="submit"]');button.disabled=true;const original=button.textContent;button.textContent='Salvando...';
 try{
  if(suggestionId){await updateDoc(doc(db,'sugestoesClinicas',suggestionId),{title,message,updatedAt:serverTimestamp(),updatedBy:auth.currentUser?.uid||''});const index=clinicalSuggestions.findIndex(item=>item.id===suggestionId);if(index>=0)clinicalSuggestions[index]={...clinicalSuggestions[index],title,message};selectedClinicalSuggestion=clinicalSuggestions.find(item=>item.id===suggestionId)||{id:suggestionId,title,message};showToast('Sugestão clínica atualizada.','success')}
  else{const reference=await addDoc(collection(db,'sugestoesClinicas'),{title,message,active:true,createdAt:serverTimestamp(),createdBy:auth.currentUser?.uid||'',updatedAt:serverTimestamp()});selectedClinicalSuggestion={id:reference.id,title,message,active:true};clinicalSuggestions.push(selectedClinicalSuggestion);showToast('Sugestão clínica cadastrada.','success')}
  clinicalSuggestions.sort((a,b)=>String(a.title).localeCompare(String(b.title),'pt-BR'));toggleClinicalSuggestionForm(false);selectClinicalSuggestion(selectedClinicalSuggestion)
 }
 catch(error){console.error(error);showToast('Não foi possível salvar a sugestão. Confira as regras do Firebase.','error')}
 finally{button.disabled=false;button.textContent=original}
}
async function deleteSelectedClinicalSuggestion(){
 if(!(currentUserIsAdmin&&adminFunctionsEnabled)){showToast('Somente o administrador pode remover sugestões.','warning');return}
 if(!selectedClinicalSuggestion?.id)return;
 if(!confirm(`Remover definitivamente a sugestão "${selectedClinicalSuggestion.title||'Sem título'}"?`))return;
 const button=document.querySelector('#deleteClinicalSuggestion');button.disabled=true;const id=selectedClinicalSuggestion.id;
 try{await deleteDoc(doc(db,'sugestoesClinicas',id));clinicalSuggestions=clinicalSuggestions.filter(item=>item.id!==id);selectedClinicalSuggestion=null;const preview=document.querySelector('#clinicalSuggestionPreview');preview.querySelector('h3').textContent='Selecione uma sugestão';preview.querySelector('.clinical-suggestion-text').textContent='O texto-base aparecerá aqui para conferência.';document.querySelector('#clinicalSuggestionAdminActions').hidden=true;document.querySelector('#applyClinicalSuggestion').disabled=true;renderClinicalSuggestions();showToast('Sugestão clínica removida.','success')}
 catch(error){console.error(error);showToast('Não foi possível remover a sugestão. Confira as regras do Firebase.','error')}
 finally{button.disabled=false}
}

function downloadWindowsStartupConfigurator(){
 const script=`@echo off
chcp 65001 >nul
title APFlow - Inicialização do Windows
echo.
echo Configurando o APFlow para iniciar com o Windows...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $startup=[Environment]::GetFolderPath('Startup'); $roots=@([Environment]::GetFolderPath('Programs'),[Environment]::GetFolderPath('CommonPrograms')); $source=Get-ChildItem -Path $roots -Filter '*.lnk' -Recurse -ErrorAction SilentlyContinue | Where-Object { $_.BaseName -like '*APFlow*' } | Select-Object -First 1; $destination=Join-Path $startup 'APFlow.lnk'; if($source){ Copy-Item $source.FullName $destination -Force } else { $pf86=[Environment]::GetEnvironmentVariable('ProgramFiles(x86)'); $browsers=@(\"$env:ProgramFiles\\Google\\Chrome\\Application\\chrome.exe\",\"$pf86\\Google\\Chrome\\Application\\chrome.exe\",\"$env:LocalAppData\\Google\\Chrome\\Application\\chrome.exe\",\"$pf86\\Microsoft\\Edge\\Application\\msedge.exe\",\"$env:ProgramFiles\\Microsoft\\Edge\\Application\\msedge.exe\"); $browser=$browsers | Where-Object { Test-Path $_ } | Select-Object -First 1; if(-not $browser){ throw 'Chrome ou Edge não encontrado.' }; $shell=New-Object -ComObject WScript.Shell; $link=$shell.CreateShortcut($destination); $link.TargetPath=$browser; $link.Arguments='--app=https://mrserluiz.github.io/APFlow/?source=startup'; $link.WorkingDirectory=Split-Path $browser; $link.IconLocation=$browser+',0'; $link.Description='APFlow - Gestão de processos clínicos'; $link.Save() }; Write-Host ''; Write-Host 'APFlow configurado com sucesso!' -ForegroundColor Green; Write-Host ('Atalho criado em: '+$destination)"
if errorlevel 1 (
 echo.
 echo Não foi possível configurar automaticamente.
 echo Digite shell:startup no Executar do Windows e copie o atalho do APFlow para a pasta.
)
echo.
pause
`;
 const blob=new Blob([script],{type:'application/octet-stream;charset=utf-8'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='Ativar_APFlow_na_Inicializacao.cmd';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);showToast('Configurador baixado. Abra o arquivo para concluir no Windows.','success',6500)
}
function openStartupSetup(){document.querySelector('#startupSetupDialog').showModal()}
function closeStartupSetup(){document.querySelector('#startupSetupDialog').close()}

function normalizePortalUrl(value){
 const url=new URL(value);
 if(url.protocol!=='https:')throw new Error('Somente endereços HTTPS são permitidos.');
 return url.href;
}
function renderPortals(){
 const root=document.querySelector('#portalList');if(!root)return;root.innerHTML='';
 if(!portals.length){root.innerHTML='<p class="authorization-empty">Nenhum portal cadastrado. O administrador pode adicionar os endereços oficiais dos convênios.</p>';return}
 portals.forEach(portal=>{
  const card=document.createElement('article');card.className='authorization-card';card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label',`Abrir portal ${portal.name}`);
  if(portal.iconUrl){const image=document.createElement('img');image.src=portal.iconUrl;image.alt='';image.addEventListener('error',()=>{image.replaceWith(createPortalInitial(portal.name))});card.append(image)}else card.append(createPortalInitial(portal.name));
  const name=document.createElement('strong');name.textContent=portal.name;const mode=document.createElement('small');mode.textContent=portal.openMode==='external'?'Nova aba':'Abrir internamente';card.append(name,mode);
  const open=()=>openPortal(portal);card.addEventListener('click',open);card.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();open()}});
  const portalCount=document.querySelector('#adminPortalCount');if(portalCount)portalCount.textContent=`${portals.length} ${portals.length===1?'portal cadastrado':'portais cadastrados'}`;
 if(currentUserIsAdmin&&adminFunctionsEnabled){
  const edit=document.createElement('button');edit.type='button';edit.className='portal-edit';edit.title='Editar autorizador';edit.setAttribute('aria-label',`Editar ${portal.name}`);edit.textContent='✎';edit.addEventListener('click',event=>{event.stopPropagation();openPortalEditor(portal)});card.append(edit);
  if(!portal.isDefault){const remove=document.createElement('button');remove.type='button';remove.className='portal-delete';remove.title='Remover portal';remove.setAttribute('aria-label',`Remover ${portal.name}`);remove.textContent='×';remove.addEventListener('click',async event=>{event.stopPropagation();if(!confirm(`Remover o portal ${portal.name}?`))return;try{await deleteDoc(doc(db,'portais',portal.id));showToast('Portal removido.')}catch(error){console.error(error);showToast('Não foi possível remover o portal.')}});card.append(remove)}
 }
  root.append(card);
 });
}
function createPortalInitial(name){const initial=document.createElement('span');initial.className='portal-initial';initial.textContent=(name||'?').trim().charAt(0).toUpperCase();return initial}
function openPortal(portal){
 currentPortalUrl=portal.url;
 if(portal.openMode==='external'){window.open(portal.url,'_blank','noopener,noreferrer');return}
 document.querySelectorAll('.authorization-card').forEach(card=>card.classList.toggle('active',card.querySelector('strong')?.textContent===portal.name));
 document.querySelector('#browserTitle').textContent=portal.name;document.querySelector('#authorizationFrame').src=portal.url;document.querySelector('#internalBrowser').hidden=false;
 document.querySelector('#internalBrowser').scrollIntoView({behavior:'smooth',block:'start'});
}
function connectPortals(){
 if(portalsConnected)return;portalsConnected=true;
 onSnapshot(query(collection(db,'portais'),orderBy('order')),snapshot=>{const saved=snapshot.docs.map(item=>({id:item.id,...item.data()})).filter(item=>item.active!==false);const savedKeys=new Set(saved.flatMap(item=>[String(item.name||'').toLowerCase(),String(item.url||'').toLowerCase()]));const defaults=defaultAuthorizationPortals.filter(item=>!savedKeys.has(item.name.toLowerCase())&&!savedKeys.has(item.url.toLowerCase()));portals=[...defaults,...saved].sort((a,b)=>(a.order||0)-(b.order||0));renderPortals()},error=>{console.error(error);portals=[...defaultAuthorizationPortals];renderPortals();showToast('Portal padrão carregado; não foi possível sincronizar outros portais.')});
}
function procedureName(person){return person.scheduleGroup||person.profession||'Fisioterapia'}

function renderTreatmentCatalog(){
 const list=document.querySelector('#adminTreatmentList');if(!list)return;list.replaceChildren();
 const term=normalizeTreatmentSearch(document.querySelector('#adminTreatmentSearch')?.value||'');
 for(const name of appointmentTreatmentChoices().filter(name=>normalizeTreatmentSearch(name).includes(term))){
  const row=document.createElement('div');row.className='admin-treatment-row';const title=document.createElement('span');title.textContent=name;
  const edit=document.createElement('button');edit.type='button';edit.className='secondary';edit.textContent='Editar';edit.onclick=()=>{
   if(!currentUserIsAdmin||!adminFunctionsEnabled)return;
   const record=treatmentCatalogRecords.find(item=>normalizeTreatmentSearch(item.name)===normalizeTreatmentSearch(name)),form=document.querySelector('#treatmentCatalogForm');
   form.elements.recordId.value=record?.id||'';form.elements.baseName.value=record?.baseName||name;form.elements.name.value=name;form.elements.name.focus();form.querySelector('button[type="submit"]').textContent='Salvar alteração';
  };row.append(title,edit);list.append(row);
 }
}
document.querySelector('#adminTreatmentSearch').addEventListener('input',renderTreatmentCatalog);
document.querySelector('#cancelTreatmentCatalogEdit').addEventListener('click',()=>{const form=document.querySelector('#treatmentCatalogForm');form.reset();form.querySelector('button[type="submit"]').textContent='Adicionar procedimento'});
document.querySelector('#treatmentCatalogForm').addEventListener('submit',async event=>{
 event.preventDefault();if(!auth.currentUser||!currentUserIsAdmin||!adminFunctionsEnabled){showToast('Somente o administrador pode alterar procedimentos.');return}
 const form=event.currentTarget,name=form.elements.name.value.trim(),baseName=form.elements.baseName.value,id=form.elements.recordId.value,button=form.querySelector('button[type="submit"]');
 if(!name)return;
 if(appointmentTreatmentChoices().some(item=>normalizeTreatmentSearch(item)===normalizeTreatmentSearch(name)&&normalizeTreatmentSearch(item)!==normalizeTreatmentSearch(baseName))){showToast('Este procedimento já existe.');return}
 button.disabled=true;
 try{
  const payload={name,kind:'appointment-treatment',active:true,baseName,updatedAt:serverTimestamp(),updatedBy:auth.currentUser.uid};
  if(id||baseName)await setDoc(doc(db,'procedimentos',id||'treatment-'+encodeURIComponent(normalizeTreatmentSearch(baseName))),payload,{merge:true});
  else await addDoc(collection(db,'procedimentos'),{...payload,createdAt:serverTimestamp(),createdBy:auth.currentUser.uid});
  form.reset();button.textContent='Adicionar procedimento';showToast('Procedimento salvo. Os agendamentos existentes foram preservados.');
 }catch(error){console.error(error);showToast('Não foi possível salvar o procedimento. Confira o acesso de administrador.')}finally{button.disabled=false}
});

function normalizeTreatmentSearch(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').replace(/\s+/g,' ').trim()}
function appointmentTreatmentChoices(){
 const names=new Map(),overrides=new Set(treatmentCatalogRecords.map(item=>normalizeTreatmentSearch(item.baseName||'')));[...clinicTreatmentTypes,...procedures].filter(name=>!overrides.has(normalizeTreatmentSearch(name))).concat(treatmentCatalogRecords.filter(item=>item.active!==false).map(item=>item.name)).forEach(value=>{const name=String(value||'').trim(),key=normalizeTreatmentSearch(name);if(name&&!names.has(key))names.set(key,name)});
 return [...names.values()].sort((a,b)=>a.localeCompare(b,'pt-BR'));
}
function hideAppointmentTreatmentOptions(){
 const input=document.querySelector('#appointmentForm [name="treatment"]'),list=document.querySelector('#appointmentTreatmentResults');if(list)list.hidden=true;input?.setAttribute('aria-expanded','false');
}
function renderAppointmentTreatmentOptions(){
 const input=document.querySelector('#appointmentForm [name="treatment"]'),list=document.querySelector('#appointmentTreatmentResults');if(!input||!list)return;
 const terms=normalizeTreatmentSearch(input.value).split(' ').filter(Boolean),matches=appointmentTreatmentChoices().filter(name=>terms.every(term=>normalizeTreatmentSearch(name).includes(term)));
 list.replaceChildren();list.hidden=false;input.setAttribute('aria-expanded','true');
 if(!matches.length){const empty=document.createElement('p');empty.textContent='Nenhum procedimento encontrado. Você pode digitar outro tratamento.';empty.setAttribute('role','presentation');list.append(empty);return}
 matches.forEach(name=>{
  const option=document.createElement('button');option.type='button';option.className='appointment-treatment-option';option.setAttribute('role','option');option.setAttribute('aria-selected',String(normalizeTreatmentSearch(name)===normalizeTreatmentSearch(input.value)));option.textContent=name;
  option.onclick=()=>{input.value=name;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();hideAppointmentTreatmentOptions()};
  option.onkeydown=event=>{if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();const buttons=[...list.querySelectorAll('button')],index=buttons.indexOf(option);buttons[(index+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus()}if(event.key==='Escape'){event.preventDefault();event.stopPropagation();input.focus();hideAppointmentTreatmentOptions()}};
  list.append(option);
 });
}



function renderProcedures(){
 renderTreatmentCatalog();
 const select=document.querySelector('#professionalProcedure');const previous=select?.value||'';
 if(select){select.innerHTML=procedures.map(name=>`<option value="${name}">${name}</option>`).join('');if(procedures.includes(previous))select.value=previous}
 const list=document.querySelector('#adminProcedureList');if(list){list.innerHTML='';procedures.forEach(name=>{const chip=document.createElement('span');chip.className='procedure-chip';chip.textContent=name;list.append(chip)})}
 if(document.querySelector('#appointmentDialog')?.open&&document.querySelector('#appointmentForm [name="treatment"]')?.getAttribute('aria-expanded')==='true')renderAppointmentTreatmentOptions();
}
function renderTherapistCounts(){
 const root=document.querySelector('#professionalDirectoryGroups');if(!root)return;root.innerHTML='';
 const available=[...procedures,...therapists.map(procedureName).filter(name=>!procedures.includes(name))];
 available.forEach((group,index)=>{
  const people=therapists.filter(person=>procedureName(person)===group);
  const section=document.createElement('details');section.open=index<6||people.length>0;
  const summary=document.createElement('summary');summary.innerHTML=`${group}<span>⌄</span>`;
  const list=document.createElement('div');
  if(!people.length)list.innerHTML='<p class="empty-mini">Nenhum profissional.</p>';
  else people.forEach(person=>appendProfessionalLink(list,person));
  section.append(summary,list);root.append(section)
 });
}
function professionalDisplayName(person){
 if(person&&(person.id==='larissa'||professionalStoredNames(person.name).includes('Dr. Alan')))return 'Dr. Alan';
 return person?.alias?.trim()||person?.name||"";
}
function appendProfessionalLink(list,person){const link=document.createElement('button');link.type='button';link.className='professional-link';link.innerHTML=`<span></span><b>›</b>`;link.querySelector("span").textContent=professionalDisplayName(person);link.title=person.name;link.addEventListener('click',()=>openProfessionalAgenda(person.name));list.append(link)}
function agendaColumnCount(person){return Math.min(6,Math.max(3,Number(person?.agendaColumns)||4))}

function configureProfessionalAgenda(person){
 if(!currentUserIsAdmin||!adminFunctionsEnabled)return;
 return openAgendaSettings(person,async config=>{
  if(!currentUserIsAdmin||!adminFunctionsEnabled)throw new Error('Somente o administrador pode configurar agendas.');
  const users=await getDocs(collection(db,'usuarios'));
  const linked=users.docs.filter(item=>agendaProfilePatch(item.data(),person,config));
  if(linked.length>400)throw new Error('Há muitas contas vinculadas para salvar de uma vez. Contate o administrador técnico.');
  await runTransaction(db,async tx=>{
   const professionalRef=doc(db,'profissionais',person.id);
   const [professionalSnapshot,...profiles]=await Promise.all([tx.get(professionalRef),...linked.map(item=>tx.get(item.ref))]);
   const current=professionalSnapshot.data();
   if(current?.name&&current.name!==person.name)throw new Error('O profissional foi alterado. Atualize a página e tente novamente.');
   tx.set(professionalRef,{name:person.name,profession:person.profession||procedureName(person),scheduleGroup:procedureName(person),agendaColumns:agendaColumnCount(person),active:person.active!==false,agendaConfig:config,updatedAt:serverTimestamp()},{merge:true});
   profiles.forEach((profile,index)=>{if(!profile.exists())return;const patch=agendaProfilePatch(profile.data(),person,config);if(patch)tx.update(linked[index].ref,{...patch,updatedAt:serverTimestamp()})});
  });
  showToast('Configuração da agenda salva. Os profissionais devem atualizar a página.','success');
 });
}


function isEvaluationAppointment(record){return Boolean(record?.evaluationPatient||record?.patientCategory==='evaluation'||isEvaluationAgenda(therapists.find(person=>professionalStoredNames(person.name).includes(record?.professional))||{name:record?.professional}))}
function clearEvaluationPatientIndex(){
 clearCalendarLocks();
 riskIndexStop?.();riskIndexStop=null;riskIndexUid='';setRiskPatients([]);evaluationIndexStops.forEach(stop=>stop());evaluationIndexStops=[];evaluationIndexSignature='';evaluationPatientRecords=[]}

let riskIndexStop=null,riskIndexUid='';
function connectPatientRiskIndex(){
 const uid=auth.currentUser?.uid;if(!uid||normalizedRole()==='profissional'||riskIndexUid===uid)return;
 riskIndexStop?.();riskIndexUid=uid;
 riskIndexStop=onSnapshot(collection(db,'pacientes'),snapshot=>{
  if(auth.currentUser?.uid!==uid)return;
  setRiskPatients(snapshot.docs.map(item=>({patientDocId:item.id,code:item.data().code,riskClassification:item.data().riskClassification||''})));
  renderAgenda();
 },error=>console.warn('Classificações de risco indisponíveis:',error.code||error.message));
}
async function syncPatientRiskAppointments(patient){
 const snapshots=await Promise.all([getDocs(query(collection(db,'agendamentos'),where('patientId','==',patient.patientDocId))),...(hasPermanentPatientCode(patient.code)?[getDocs(query(collection(db,'agendamentos'),where('code','==',String(patient.code))))]:[])]);
 const matches=new Map();snapshots.forEach(snapshot=>snapshot.docs.forEach(item=>{const data=item.data(),id=data.patientId||data.patientDocId;if(id&&id!==patient.patientDocId)return;if(String(data.riskClassification||'')!==String(patient.riskClassification||''))matches.set(item.id,item)}));
 await commitBatches([...matches.values()].map(item=>batch=>batch.update(doc(db,'agendamentos',item.id),{riskClassification:patient.riskClassification||'',updatedAt:serverTimestamp()})));
}

function connectEvaluationPatientIndex(){
 connectPatientRiskIndex();
 const uid=auth.currentUser?.uid;if(!uid||normalizedRole()==='profissional')return;
 const names=[...new Set(therapists.filter(person=>isEvaluationAgenda(person)).flatMap(person=>professionalStoredNames(person.name)))].sort();
 const signature=uid+'|'+JSON.stringify(names);if(signature===evaluationIndexSignature)return;clearEvaluationPatientIndex();evaluationIndexSignature=signature;
 const chunks=new Map();for(let start=0;start<names.length;start+=10){const index=start/10,group=names.slice(start,start+10);
  evaluationIndexStops.push(onSnapshot(query(collection(db,'agendamentos'),where('professional',group.length===1?'==':'in',group.length===1?group[0]:group)),snapshot=>{
   if(auth.currentUser?.uid!==uid||normalizedRole()==='profissional')return;
   chunks.set(index,snapshot.docs.map(item=>({id:item.id,...item.data(),evaluationPatient:true})).filter(item=>item.patient&&!item.locked&&!item.cancelled));evaluationPatientRecords=[...chunks.values()].flat();
   patientDirectoryPool=mergeEvaluationPatients(patientDirectoryPool,evaluationPatientRecords);requestPatientPool=mergeEvaluationPatients(requestPatientPool,evaluationPatientRecords);
   renderAgenda();if(document.querySelector('#patientSearchDialog')?.open)renderPatientSearch();if(document.querySelector('#requestDialog')?.open)renderRequestPatientResults();
   if(appointmentSelectedPatient)markEvaluationPatient(appointmentForm.elements.patient,appointmentSelectedPatient,evaluationPatientRecords);
  },error=>console.warn('Índice da Avaliação indisponível:',error.code||error.message)));
 }
}

function renderTherapists(){
 connectEvaluationPatientIndex();
 const filter=document.querySelector('#therapistFilter');const request=document.querySelector('#requestTherapist');const agenda=document.querySelector('#agendaProfessional');
 const selectedFilter=filter.value;const selectedRequest=request.value;const selectedAgenda=agenda.value;
 filter.replaceChildren(new Option('Todas',''),...therapists.map(t=>{const option=new Option(professionalDisplayName(t),t.name);option.title=t.name;return option;}));
 request.replaceChildren(new Option('Selecione',''),...therapists.filter(t=>t.active!==false).map(t=>{const option=new Option(professionalDisplayName(t),t.name);option.title=t.name;return option;}));
 agenda.replaceChildren(new Option('Todos os profissionais',''),...therapists.map(t=>{const option=new Option(professionalDisplayName(t)+(t.active===false?' (inativo)':''),t.name);option.title=t.name;return option;}));
 if(therapists.some(t=>t.name===selectedFilter))filter.value=selectedFilter;if(therapists.some(t=>t.name===selectedRequest))request.value=selectedRequest;if(therapists.some(t=>t.name===selectedAgenda))agenda.value=selectedAgenda;
 renderProcedures();renderTherapistCounts();
 const adminList=document.querySelector('#adminTherapistList');const professionalCount=document.querySelector('#adminProfessionalCount');if(professionalCount)professionalCount.textContent=`${therapists.length} ${therapists.length===1?'profissional':'profissionais'}`;
 const inactiveList=document.querySelector('#inactiveProfessionalList');
 if(inactiveList)inactiveList.innerHTML=therapists.some(p=>p.active===false)?'':'<p class="empty-mini">Nenhum profissional inativo.</p>';
 adminList.innerHTML=therapists.some(p=>p.active!==false)?'':'<p class="empty-mini">Nenhum profissional cadastrado.</p>';
 therapists.forEach(person=>{
  const row=document.createElement('div');row.className='admin-row';row.dataset.professionalRow=person.id;const currentColumns=agendaColumnCount(person);
  row.innerHTML=`<div><strong>${person.name}</strong><small>${procedureName(person)}</small></div><label class="column-setting">Agenda <select aria-label="Colunas da agenda de ${person.name}">${[3,4,5,6].map(value=>`<option value="${value}" ${currentColumns===value?'selected':''}>${value} colunas</option>`).join('')}</select></label>`;
  const select=row.querySelector('select');if(isListAgenda(person))select.closest('label').hidden=true;select.addEventListener('change',async event=>{event.target.disabled=true;try{const payload={name:person.name,profession:person.profession||procedureName(person),scheduleGroup:procedureName(person),agendaColumns:Number(event.target.value),active:person.active!==false,updatedAt:serverTimestamp()};await setDoc(doc(db,'profissionais',person.id),payload,{merge:true});showToast('Formato da agenda atualizado.')}catch(error){console.error(error);showToast('Não foi possível atualizar a agenda.')}finally{event.target.disabled=false}});const actions=document.createElement('div');actions.style.cssText='display:flex;flex-wrap:wrap;gap:6px';const configure=document.createElement('button');configure.type='button';configure.className='secondary';configure.textContent='Configurar agenda';configure.onclick=()=>configureProfessionalAgenda(person);actions.append(configure);
  for(const [label,remove] of [['Abrir ficha',false],[person.active===false?'Reativar':'Inativar',true]]){
   const action=document.createElement('button');action.type='button';action.className=remove?'danger-button':'secondary';action.textContent=label;
   action.addEventListener('click',async()=>{
    if(!currentUserIsAdmin||!adminFunctionsEnabled)return;
    if(!remove){openProfessionalProfile(person);return}
    const name=person.name;
    if(!name||(!remove&&name===person.name))return;
    if(person.active!==false&&!confirm('Inativar '+person.name+'? Agendamentos e relatórios existentes serão preservados.'))return;
    if(!remove&&(/[<>"&]/.test(name)||therapists.some(p=>p.id!==person.id&&professionalStoredNames(p.name).some(old=>old.toLowerCase()===name.toLowerCase())))){showToast('Informe um nome válido que não esteja em uso.');return}
    action.disabled=true;
    try{
     await setDoc(doc(db,'profissionais',person.id),{name,profession:person.profession||procedureName(person),scheduleGroup:procedureName(person),agendaColumns:agendaColumnCount(person),active:person.active===false,previousNames:[...new Set([...(person.previousNames||[]),person.name])],updatedAt:serverTimestamp()},{merge:true});
     showToast(person.active===false?'Profissional reativado.':'Profissional inativado. Histórico preservado.');
    }catch(error){console.error(error);showToast('Não foi possível atualizar o profissional.')}finally{action.disabled=false}
   });actions.append(action);
   if(!remove&&person.active!==false){
    const generate=document.createElement('button');generate.type='button';generate.className='secondary';generate.textContent='Gerar código';
    generate.addEventListener('click',()=>{
     if(!currentUserIsAdmin||!adminFunctionsEnabled)return;
     openProfessionalProfile(person);
     if(professionalProfileDialog?.open)document.querySelector('#generateProfessionalInvite').click();
    });
    actions.append(generate);
   }
  }
  row.style.flexWrap='wrap';row.append(actions);(person.active===false&&inactiveList?inactiveList:adminList).append(row)
 });
 renderAgenda();
}
function switchPage(view,persist=true){rememberEvaluationPosition(document);const available=[...document.querySelectorAll('.tool[data-view]')].filter(item=>!item.hidden).map(item=>item.dataset.view);const target=available.includes(view)?view:'inicio';document.querySelectorAll('.tool[data-view]').forEach(item=>item.classList.toggle('active',item.dataset.view===target));document.querySelectorAll('.page-view').forEach(page=>page.hidden=page.dataset.page!==target);if(target==='agendas')restoreEvaluationPosition(document);if(persist)localStorage.setItem('apflow.activePage',target)}
function openProfessionalAgenda(name){switchPage('agendas');const agenda=document.querySelector('#agendaProfessional');agenda.value=name;connectAppointments();showToast(`Agenda de ${name}`)}


async function commitSchedulePatientAction(action){
 await runTransaction(db,async tx=>{
  const ref=doc(db,'agendamentos',action.appointment.id),snapshot=await tx.get(ref),current=snapshot.data();
  if(!snapshot.exists()||current.cancelled||current.date!==action.appointment.date||current.time!==action.appointment.time||current.professional!==action.appointment.professional)throw new Error('O agendamento mudou. Selecione o paciente novamente.');
  if(action.type==='confirmar'){
   if(current.date!==attendanceDayKey())throw new Error('A presença deve ser confirmada no dia do atendimento.');
   if(current.present)return;
   tx.update(ref,{present:true,presentDate:attendanceDayKey(),presentAt:serverTimestamp(),presentBy:auth.currentUser.uid,updatedAt:serverTimestamp()});
  }else if(action.type==='desmarcar')tx.update(ref,{cancelled:true,cancelledAt:serverTimestamp(),cancelledBy:auth.currentUser.uid,updatedAt:serverTimestamp()});
 });
}

function attendanceDayKey(){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(type=>parts.find(part=>part.type===type).value).join('-')}
document.addEventListener('pointerdown',event=>{
 if(!selectedAgendaAppointment&&!moveSource)return;
 if(event.target.closest('dialog,[data-agenda-action],.appointment-slot.occupied,.evaluation-occupied'))return;
 if(moveSource&&event.target.closest('button,input,select,label,.calendar-days'))return;
 resetAgendaMode();
});

const agendaPrintMenu=document.querySelector('#agendaPrintMenu');
function closeAgendaPrintMenu(){try{agendaPrintMenu.hidePopover?.()}catch{}agendaPrintMenu.hidden=true;document.querySelector('[data-agenda-action="imprimir"]').setAttribute('aria-expanded','false')}
function positionAgendaPrintMenu(){
 if(agendaPrintMenu.hidden)return;
 const button=document.querySelector('[data-agenda-action="imprimir"]'),rect=button.getBoundingClientRect(),width=Math.min(230,window.innerWidth-16);
 if(!rect.width){closeAgendaPrintMenu();return}
 agendaPrintMenu.style.width=width+'px';agendaPrintMenu.style.left=Math.max(8,Math.min(rect.left,window.innerWidth-width-8))+'px';agendaPrintMenu.style.top=(rect.bottom+4)+'px';
 agendaPrintMenu.style.maxHeight=Math.max(40,Math.min(210,window.innerHeight-rect.bottom-12))+'px';
}
function toggleAgendaPrintMenu(){
 if(!agendaPrintMenu.hidden){closeAgendaPrintMenu();return}
 agendaPrintMenu.hidden=false;positionAgendaPrintMenu();if(agendaPrintMenu.hidden)return;
 if(agendaPrintMenu.showPopover){agendaPrintMenu.setAttribute('popover','manual');try{agendaPrintMenu.showPopover()}catch{}}
 document.querySelector('[data-agenda-action="imprimir"]').setAttribute('aria-expanded','true');
}
document.addEventListener('pointerdown',event=>{if(!event.target.closest('#agendaPrintMenu,[data-agenda-action="imprimir"]'))closeAgendaPrintMenu()});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!agendaPrintMenu.hidden){event.preventDefault();closeAgendaPrintMenu();document.querySelector('[data-agenda-action="imprimir"]').focus()}});
document.addEventListener('scroll',positionAgendaPrintMenu,true);window.addEventListener('resize',positionAgendaPrintMenu);


function selectedAgendaPatient(){
 if(selectedAgendaAppointment)return {...selectedAgendaAppointment};
 const selected=document.querySelector('#agendaSchedule [data-appointment-id].selected-patient');
 return selected?appointments.find(item=>item.id===selected.dataset.appointmentId&&!item.cancelled&&!item.locked)||null:null;
}
function setAgendaMode(mode){
 const selected=selectedAgendaPatient();
 const applySelection=selected&&['desmarcar','remarcar','confirmar','cadastro','visualizacao','cobranca'].includes(mode);

 if((mode==='travar'||mode==='destravar')&&agendaMode===mode){resetAgendaMode();showToast('Modo Agendar reativado.');return}
 agendaMode=mode;if(agendaMode!=='remarcar')moveSource=null;
 document.querySelectorAll('[data-agenda-action]').forEach(button=>{const active=button.dataset.agendaAction===agendaMode;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active))});
 if(applySelection){
  if(mode==='remarcar'&&moveSource?.id===selected.id){renderAgenda();return}
  void handleSlotClick({dataset:{time:selected.time,column:String(selected.column||1)}},selected,true);
  return;
 }
 renderAgenda();
 const instructions={agendar:'Selecione uma célula vazia para abrir o agendamento.',desmarcar:'Selecione o paciente que deseja desmarcar.',remarcar:'Selecione o paciente que será transferido.',encaixar:'Selecione uma das células vazias exibidas.',confirmar:'Selecione o paciente que está no local.',cadastro:'Selecione o paciente para abrir o cadastro.',cobranca:'Selecione o paciente que deseja cobrar.',visualizacao:'Selecione o paciente para consultar seu histórico.',travar:'Selecione a célula que deseja bloquear.',destravar:'Selecione uma célula com horário travado.'};
 if(agendaMode)showToast(instructions[agendaMode]||'Selecione uma célula da agenda.');
}
function resetAgendaMode(){
 agendaMode='agendar';moveSource=null;selectedAgendaAppointment=null;
 document.querySelectorAll('[data-agenda-action]').forEach(button=>{const active=button.dataset.agendaAction==='agendar';button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active))});
 renderAgenda();
}
async function handleSlotClick(slot,appointment,fromToolbar=false){
 if(!fromToolbar&&appointment&&selectedAgendaAppointment?.id===appointment.id&&!moveSource){resetAgendaMode();return}
 if(agendaMode==='remarcar'&&moveSource&&appointment&&moveSource.id===appointment.id){resetAgendaMode();return}
 if(canOpenPatientEvolution(appointment)&&(!agendaMode||(agendaMode==='agendar'&&normalizedRole()!=='admin'))){await showPatientEvolution(appointment);return}
 if(!agendaMode)return;
 if(appointment?.locked){
  if(agendaMode!=='destravar'){showToast('Este horário está travado. Use Destravar.');return}
  try{await updateDoc(doc(db,'agendamentos',appointment.id),{locked:false,updatedAt:serverTimestamp()});showToast('Horário destravado. Selecione outro horário ou outra função.')}catch(error){console.error(error);showToast('Não foi possível destravar o horário.')}return;
 }
 if(agendaMode==='destravar'){showToast('Selecione uma célula com cadeado.');return}
 if(agendaMode==='agendar'||agendaMode==='encaixar'){
  if(appointment){
   if(agendaMode==='encaixar'){showToast('Selecione uma célula vazia.');return}
   if(selectedAgendaAppointment?.id===appointment.id){selectedAgendaAppointment=null;renderAgenda();return}
   selectedAgendaAppointment={...appointment};renderAgenda();showToast('Paciente selecionado. Escolha uma ação na barra da agenda.');return
  }
  selectedAgendaAppointment=null;openAppointment(slot,null,agendaMode);return;
 }
 if(agendaMode==='travar'){
  if(appointment){showToast('Somente horários vazios podem ser travados.');return}
  try{await addDoc(collection(db,'agendamentos'),{professional:document.querySelector('#agendaProfessional').value,date:dateKey(selectedDate),time:slot.dataset.time,column:Number(slot.dataset.column),locked:true,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});showToast('Horário travado. Selecione outro horário ou outra função.')}catch(error){console.error(error);showToast('Não foi possível travar o horário.')}return;
 }
 if(agendaMode==='confirmar'){
  if(!appointment){showToast('Selecione um paciente agendado.');return}
  if(appointment.date!==attendanceDayKey()){showToast('A presença deve ser confirmada no dia do atendimento.');return}
  if(appointment.present){showToast('O paciente já está marcado como presente.');return}
  pendingScheduleAction={type:'confirmar',appointment};document.querySelector('#scheduleActionTitle').textContent='Confirmar presença';document.querySelector('#schedulePatientSummary').innerHTML=`<strong>${appointment.patient}</strong><span>${slot.dataset.time.replace(':','h')} • ${appointment.agreement||'Sem convênio'}</span><small>Nº ${appointment.code||'—'} • ${appointment.treatment||'Sem tratamento informado'}</small>`;document.querySelector('#scheduleActionMessage').textContent='Tem certeza de que este paciente está no local?';document.querySelector('#confirmScheduleAction').textContent='Confirmar presença';document.querySelector('#scheduleActionDialog').dataset.action='confirmar';document.querySelector('#scheduleActionDialog').showModal();return;
 }
 if(agendaMode==='desmarcar'){
  if(!appointment){showToast('Selecione um paciente agendado.');return}
  pendingScheduleAction={type:'desmarcar',appointment};document.querySelector('#scheduleActionTitle').textContent='Desmarcar paciente';document.querySelector('#confirmScheduleAction').textContent='Desmarcar';document.querySelector('#scheduleActionDialog').dataset.action='desmarcar';document.querySelector('#schedulePatientSummary').innerHTML=`<strong>${appointment.patient}</strong><span>${slot.dataset.time.replace(':','h')} • ${appointment.agreement||'Sem convênio'}</span><small>Nº ${appointment.code||'—'} • ${appointment.treatment||'Sem tratamento informado'}</small>`;document.querySelector('#scheduleActionMessage').textContent='Deseja cancelar este agendamento e liberar a célula?';document.querySelector('#scheduleActionDialog').showModal();return;
 }
 if(agendaMode==='cadastro'){
  if(!appointment){showToast('Selecione uma célula com paciente.');return}
  openPatientRecord(appointment);resetAgendaMode();return;
 }
 if(agendaMode==='visualizacao'){
  if(!appointment){showToast('Selecione uma célula com paciente.');return}
  openAppointmentHistory(appointment);resetAgendaMode();return;
 }
 if(agendaMode==='cobranca'){
  if(!appointment){showToast('Selecione uma célula com paciente.');return}
  pendingChargeAppointment=appointment;document.querySelector('#chargePatientName').textContent=appointment.patient;document.querySelector('#chargePatientSummary').innerHTML=`<strong>${appointment.patient}</strong><span>${slot.dataset.time.replace(':','h')} • ${appointment.agreement||'Sem convênio'}</span><small>Nº ${appointment.code||'—'} • ${appointment.treatment||'Sem tratamento informado'}</small>`;document.querySelector('#confirmCharge').disabled=appointment.billed===true;document.querySelector('#confirmCharge').textContent=appointment.billed?'✓ Atendimento já cobrado':'💼 Cobrar';document.querySelector('#chargeDialog').showModal();return;
 }
 if(agendaMode==='remarcar'){
  if(!moveSource){
   if(!appointment){showToast('Primeiro selecione o paciente que será remarcado.');return}
   if(appointment.present){showToast('Pacientes confirmados não podem ser remarcados.');return}
   moveSource={...appointment};renderAgenda();showToast('Agora selecione uma célula vazia em qualquer agenda.');return;
  }
  if(appointment){showToast('O novo destino precisa ser uma célula vazia.');return}
  try{
   const source={...moveSource},professional=document.querySelector('#agendaProfessional').value,date=dateKey(selectedDate),time=slot.dataset.time,column=Number(slot.dataset.column);
   const profile=therapists.find(item=>item.name===professional)||{name:professional};
   if(!source.patientId&&!source.patientDocId&&!hasPermanentPatientCode(source.code)&&!isEvaluationAgenda(profile)){showToast('Conclua o cadastro do paciente antes de transferir para outra categoria.');return}
   const occupied=await getDocs(query(collection(db,'agendamentos'),where('date','==',date)));
   if(occupied.docs.some(item=>{const data=item.data();return item.id!==source.id&&professionalStoredNames(professional).includes(data.professional)&&data.time===time&&Number(data.column)===column&&!data.cancelled&&(data.patient||data.locked===true)})){showToast('Este horário foi ocupado. Escolha outra célula livre.');return}
   await runTransaction(db,async tx=>{
    const ref=doc(db,'agendamentos',source.id),snapshot=await tx.get(ref),current=snapshot.data();
    if(!snapshot.exists()||current.cancelled||current.present||current.date!==source.date||current.time!==source.time||current.professional!==source.professional)throw new Error('O agendamento de origem mudou. Selecione novamente.');
    tx.update(ref,{professional,date,time,column,rescheduleHistory:[...(current.rescheduleHistory||[]),{date:current.date,time:current.time,column:current.column,professional:current.professional,movedAt:new Date().toISOString(),movedBy:auth.currentUser.uid}],updatedAt:serverTimestamp()});
   });showToast('Paciente remarcado com sucesso.');resetAgendaMode();connectAppointments()
  }catch(error){console.error(error);showToast(error.message||'Não foi possível remarcar o paciente.')}

 }
}
function createAgendaSlot(time,column,appointment,emptyLabel){
 const slot=document.createElement('button');slot.className=`appointment-slot column-${column}`;slot.type='button';slot.dataset.time=time;slot.dataset.column=column;if(appointment?.id)slot.dataset.appointmentId=appointment.id;
 if(appointment?.locked){slot.classList.add('locked');slot.innerHTML=`<span class="slot-time">${time.replace(':','h')}</span><span class="slot-empty"><b>🔒 HORÁRIO TRAVADO</b></span>`}
 else if(appointment){slot.classList.add('occupied');if(moveSource?.id===appointment.id)slot.classList.add('move-source');if(selectedAgendaAppointment?.id===appointment.id)slot.classList.add('selected-patient');slot.innerHTML=`<span class="slot-time">${time.replace(':','h')}</span><span class="patient-name">${appointment.patient}</span><small>${appointment.agreement||''}</small><small>${appointment.treatment||''}</small><small>Nº ${appointment.code||''}</small><span class="patient-actions">${appointment.billed?'💼':''} ${appointment.present?'✅':''}</span>`}
 else slot.innerHTML=`<span class="slot-time">${time.replace(':','h')}</span><span class="slot-empty">${emptyLabel}</span>`;
 if(appointment?.patient){markEvaluationPatient(slot.querySelector('.patient-name'),appointment,evaluationPatientRecords);applyPatientRiskColor(slot.querySelector('.patient-name'),appointment)}
 slot.addEventListener('click',()=>handleSlotClick(slot,appointment));slot.addEventListener('dblclick',event=>{if(appointment?.locked)return;event.preventDefault();if(appointment){if(!canOpenPatientEvolution(appointment))openPatientRecord(appointment)}else openAppointment(slot,null,'agendar')});return slot;
}
function renderAgenda(){
 const root=document.querySelector('#agendaSchedule');disposeEvaluationLists(root);const selectedName=document.querySelector('#agendaProfessional').value;const professional=therapists.find(person=>person.name===selectedName);const columns=agendaColumnCount(professional);
 root.style.setProperty('--agenda-columns',columns);root.dataset.columns=String(columns);root.innerHTML='';root.classList.remove('evaluation-agenda-root');
 if(!selectedName){root.innerHTML='<div class="agenda-welcome"><strong>Selecione um profissional</strong><p>Escolha uma agenda para visualizar os horários da manhã e da tarde.</p></div>';return}
 if(isListAgenda(professional||{name:selectedName})){
  root.classList.add('evaluation-agenda-root');
  renderEvaluationAgenda(root,appointments,dateKey(selectedDate),professional,{storageNamespace:auth.currentUser?.uid||'staff',evaluationPatients:evaluationPatientRecords,onActivate:(time,column,item,row)=>handleSlotClick(row,item),onDoubleActivate:(time,column,item,row)=>{if(item?.locked)return;if(item){if(!canOpenPatientEvolution(item))openPatientRecord(item)}else openAppointment(row,null,'agendar')}});
  root.querySelectorAll('tbody tr').forEach(row=>{const item=appointments.find(item=>item.date===dateKey(selectedDate)&&item.time===row.dataset.time&&Number(item.column||1)===Number(row.dataset.column||1)&&!item.cancelled);if(item?.id)row.dataset.appointmentId=item.id;row.classList.toggle('selected-patient',Boolean(item&&item.id===selectedAgendaAppointment?.id));row.classList.toggle('move-source',Boolean(item&&item.id===moveSource?.id))});
  return;
 }
 const allowedPeriods=professional?.scheduleGroup?.includes('Manhã')?['manha']:professional?.scheduleGroup?.includes('Tarde')?['tarde']:['manha','tarde'];
 const activeAppointments=appointments.filter(item=>item.cancelled!==true&&item.locked!==false);
 Object.entries(agendaSlotGroups(professional,activeAppointments)).forEach(([period,slots])=>{
  const divider=document.createElement('div');divider.className='period-divider';divider.textContent=period==='manha'?'Bloco da manhã':'Bloco da tarde';root.append(divider);
  const markers=document.createElement('div');markers.className='column-markers';markers.innerHTML=Array.from({length:columns},(_,index)=>`<span class="column-${index+1}"></span>`).join('');root.append(markers);
  if(agendaMode==='encaixar'){
   const fitGrid=document.createElement('div');fitGrid.className='fit-grid';let emptyCount=0;
   for(let column=1;column<=columns;column++){let compactRow=1;slots.forEach(time=>{const appointment=activeAppointments.find(item=>item.time===time&&Number(item.column)===column);if(appointment)return;const slot=createAgendaSlot(time,column,null,'Clique para encaixar');slot.style.gridColumn=column;slot.style.gridRow=compactRow++;fitGrid.append(slot);emptyCount++})}
   if(emptyCount)root.append(fitGrid);else{const empty=document.createElement('p');empty.className='fit-empty';empty.textContent='Não há células vazias neste período.';root.append(empty)}return;
  }
  slots.forEach(time=>{const row=document.createElement('div');row.className='schedule-row';for(let column=1;column<=columns;column++){const appointment=activeAppointments.find(item=>item.time===time&&Number(item.column)===column);row.append(createAgendaSlot(time,column,appointment,agendaMode?'Clique para selecionar':'Dois cliques para agendar'))}root.append(row)});
 });
}
function connectAppointments(){connectCalendarLocks();const professional=document.querySelector('#agendaProfessional').value;const scope=professional+'|'+dateKey(selectedDate);if(agendaSelectionScope!==scope)selectedAgendaAppointment=null;agendaSelectionScope=scope;if(stopAppointments)stopAppointments();appointments=[];if(!professional){renderAgenda();return}const acceptedNames=new Set(professionalStoredNames(professional));stopAppointments=onSnapshot(query(collection(db,'agendamentos'),where('date','==',dateKey(selectedDate))),snapshot=>{appointments=snapshot.docs.map(item=>({id:item.id,...item.data()})).filter(item=>acceptedNames.has(item.professional));if(selectedAgendaAppointment){const current=appointments.find(item=>item.id===selectedAgendaAppointment.id&&!item.cancelled&&!item.locked);selectedAgendaAppointment=current?{...current}:null}renderAgenda()},error=>{console.error(error);appointments=[];renderAgenda();showToast('Publique as regras do Firestore para usar a agenda.')})}
const appointmentDialog=document.querySelector('#appointmentDialog');const appointmentForm=document.querySelector('#appointmentForm');
const appointmentTreatmentInput=appointmentForm.elements.treatment;
appointmentTreatmentInput.addEventListener('input',renderAppointmentTreatmentOptions);
appointmentTreatmentInput.addEventListener('focus',renderAppointmentTreatmentOptions);
appointmentTreatmentInput.addEventListener('click',renderAppointmentTreatmentOptions);
document.addEventListener('click',event=>{if(!event.target.closest('.appointment-treatment-field'))hideAppointmentTreatmentOptions()});
appointmentTreatmentInput.addEventListener('keydown',event=>{
 if(event.key==='ArrowDown'){event.preventDefault();renderAppointmentTreatmentOptions();document.querySelector('#appointmentTreatmentResults button')?.focus()}
 if(event.key==='Enter'&&!document.querySelector('#appointmentTreatmentResults').hidden){event.preventDefault();document.querySelector('#appointmentTreatmentResults button')?.click()}
 if(event.key==='Escape'&&!document.querySelector('#appointmentTreatmentResults').hidden){event.preventDefault();event.stopPropagation();hideAppointmentTreatmentOptions()}
});
appointmentDialog.addEventListener('close',hideAppointmentTreatmentOptions);
let appointmentSelectedPatient=null;let appointmentCodeTimer=null;
let appointmentPatientDirectory=null;let appointmentPatientSearchVersion=0;
const appointmentPatientResults=document.querySelector('#appointmentPatientResults');
function appointmentBirthDate(value){return value?String(value).split('-').reverse().join('/'):''}
function appointmentPatientMatches(patient,search){
 const term=normalizedLookup(search).trim().replace(/\s+/g,' ');
 if(!term)return false;
 const compact=value=>normalizedLookup(value).replace(/[^a-z0-9]/g,'');
 const name=normalizedLookup(patient.patient||'');
 if(/[a-z]/.test(term)&&term.split(' ').every(part=>name.includes(part)))return true;
 const key=compact(term);
 if(!key)return false;
 const birthDate=String(patient.birthDate||'');
 const values=[patient.code,patient.cpf,patient.rg,birthDate,appointmentBirthDate(birthDate)];
 return values.some(value=>value!=null&&compact(value).includes(key));
}

function hasPermanentPatientCode(value){const code=String(value??'').trim();return Boolean(code&&!/^0+$/.test(code))}
function appointmentAllowsProvisional(){const name=document.querySelector('#agendaProfessional').value;return isEvaluationAgenda(therapists.find(person=>person.name===name)||{name})}
function selectedAppointmentPatientRegistered(){return Boolean(appointmentSelectedPatient&&(appointmentSelectedPatient.patientDocId||appointmentSelectedPatient.patientId||hasPermanentPatientCode(appointmentSelectedPatient.code)))}
function syncAppointmentPatientMode(){
 const allowed=appointmentAllowsProvisional(),provisional=allowed&&!selectedAppointmentPatientRegistered();
 const form=appointmentForm.elements;form.patientSearch.required=!allowed;
 const label=document.querySelector('#appointmentPatientSearchLabel');if(label)label.textContent=allowed?'Localizar paciente (opcional)':'Localizar paciente *';
 form.patient.readOnly=!provisional;form.patient.placeholder=provisional?'Digite o nome para reservar a avaliação':'';
 form.birthDate.readOnly=!provisional;form.agreement.readOnly=false;form.agreement.required=true;form.agreement.placeholder='Informe o convênio ou Particular';
 if(provisional){form.code.value='0';form.patientId.value='';if(!form.treatment.value)form.treatment.value='Avaliação'}
 return provisional;
}

function clearAppointmentPatient(message='Pesquise por nome, código, CPF, data de nascimento ou RG.'){
 const draft=appointmentAllowsProvisional()&&!appointmentForm.elements.patient.readOnly?{patient:appointmentForm.elements.patient.value,birthDate:appointmentForm.elements.birthDate.value,agreement:appointmentForm.elements.agreement.value}:null;
 appointmentSelectedPatient=null;
 appointmentForm.elements.patient.classList?.remove('evaluation-patient-name');
 ['code','patient','birthDate','agreement','patientId'].forEach(field=>{if(appointmentForm.elements[field])appointmentForm.elements[field].value=''});
 if(draft)for(const [field,value] of Object.entries(draft))appointmentForm.elements[field].value=value;
 const provisional=syncAppointmentPatientMode();
 const status=document.querySelector('#appointmentPatientStatus');status.textContent=provisional?'Avaliação sem cadastro: informe o nome. O código ficará 0 até vincular o cadastro definitivo.':message;status.className='appointment-patient-status full';
}
function fillAppointmentPatient(patient){
 appointmentSelectedPatient=patient;
 appointmentForm.elements.patientId.value=patient.patientDocId||patient.id||'';
 appointmentForm.elements.code.value=String(patient.code??'');
 appointmentForm.elements.patient.value=patient.patient||'';
 appointmentForm.elements.birthDate.value=appointmentBirthDate(patient.birthDate);
 appointmentForm.elements.agreement.value=patient.agreement||'';
 appointmentPatientResults.replaceChildren();appointmentPatientResults.hidden=true;
 syncAppointmentPatientMode();if(typeof markEvaluationPatient==='function')markEvaluationPatient(appointmentForm.elements.patient,patient,evaluationPatientRecords);
 const status=document.querySelector('#appointmentPatientStatus');status.textContent=patient.provisionalPatient?'Paciente da Avaliação sem cadastro definitivo — código 0.':'Paciente selecionado. Código e dados preenchidos pelo cadastro.';status.className='appointment-patient-status full found';
}
async function findAppointmentPatient(showNotFound=true,fromName=false){
 const search=appointmentForm.elements[fromName?'patient':'patientSearch'].value.trim();
 const anchor=appointmentForm.elements[fromName?'patient':'patientSearch'].closest?.('label');if(anchor)anchor.after(appointmentPatientResults);
 clearTimeout(appointmentCodeTimer);
 const request=++appointmentPatientSearchVersion;
 appointmentPatientResults.replaceChildren();appointmentPatientResults.hidden=true;
 if(!search){if(!fromName)clearAppointmentPatient();return null}
 if(!fromName)clearAppointmentPatient('Localizando cadastro...');
 const status=document.querySelector('#appointmentPatientStatus');status.classList.add('searching');
 try{
  if(!appointmentPatientDirectory){
   appointmentPatientDirectory=getDocs(collection(db,'pacientes')).then(snapshot=>snapshot.docs.map(item=>({...item.data(),patientDocId:item.id})));
  }
  const registered=await appointmentPatientDirectory;const patients=typeof mergeEvaluationPatients==='function'?mergeEvaluationPatients(registered,evaluationPatientRecords):registered;
  if(request!==appointmentPatientSearchVersion||!appointmentDialog.open)return null;
  const matches=patients.filter(patient=>appointmentPatientMatches(patient,search)).sort((a,b)=>String(a.patient||'').localeCompare(String(b.patient||''),'pt-BR'));
  if(matches.length===1&&!fromName){fillAppointmentPatient(matches[0]);return matches[0]}
  if(!matches.length){if(fromName){status.classList.remove('searching');status.textContent='Nome livre para avaliação. Código 0 até vincular um cadastro.';return null}clearAppointmentPatient(showNotFound?'Nenhum paciente encontrado. Confira os dados ou cadastre o paciente antes de agendar.':'');status.classList.add('not-found');return null}
  status.textContent=matches.length+' pacientes encontrados. Selecione o cadastro correto'+(matches.length>30?' ou refine a pesquisa (mostrando os primeiros 30).':'.');
  status.className='appointment-patient-status full';
  for(const patient of matches.slice(0,30)){
   const button=document.createElement('button');button.type='button';button.className='appointment-patient-result';
   const name=document.createElement('strong');name.textContent=patient.patient||'Paciente sem nome';if(typeof markEvaluationPatient==='function')markEvaluationPatient(name,patient,evaluationPatientRecords);
   const detail=document.createElement('span');detail.textContent='Código: '+(patient.code??'—')+' • Nascimento: '+(appointmentBirthDate(patient.birthDate)||'—')+' • CPF: '+(patient.cpf||'—')+' • RG: '+(patient.rg||'—')+(typeof evaluationPatientLabel==='function'&&evaluationPatientLabel(patient)?' • '+evaluationPatientLabel(patient):'');
   button.append(name,detail);
   button.addEventListener('click',()=>{
    if(request!==appointmentPatientSearchVersion)return;
    appointmentPatientSearchVersion++;fillAppointmentPatient(patient);appointmentForm.elements.patientSearch.value=patient.patient||String(patient.code??'');appointmentForm.elements.treatment.focus();
   });
   appointmentPatientResults.append(button);
  }
  appointmentPatientResults.hidden=false;return null;
 }catch(error){
  if(request!==appointmentPatientSearchVersion||!appointmentDialog.open)return null;
  appointmentPatientDirectory=null;console.error(error);if(!fromName)clearAppointmentPatient('Não foi possível consultar os cadastros. Tente novamente.');else status.textContent='Não foi possível consultar sugestões. O nome digitado foi mantido.';status.classList.add('not-found');return null;
 }
}
function openAppointment(slot,appointment,context='agendar'){
 if(!appointment&&therapists.some(p=>p.active===false&&p.name===document.querySelector('#agendaProfessional').value)){showToast('Profissional inativo. Reative para criar novos agendamentos.');return;}
 appointmentContext=context;appointmentForm.reset();appointmentSelectedPatient=null;
 clearTimeout(appointmentCodeTimer);appointmentPatientSearchVersion++;appointmentPatientDirectory=null;appointmentPatientResults.replaceChildren();appointmentPatientResults.hidden=true;
 appointmentForm.elements.appointmentId.value=appointment?.id||'';appointmentForm.elements.time.value=slot.dataset.time;appointmentForm.elements.column.value=slot.dataset.column;
 document.querySelector('#appointmentTitle').textContent=appointment?'Cadastro do paciente':context==='encaixar'?'Encaixar às '+slot.dataset.time:'Agendar às '+slot.dataset.time;
 if(appointment){
  ['patient','code','birthDate','agreement','treatment','patientId'].forEach(field=>{if(appointmentForm.elements[field])appointmentForm.elements[field].value=field==='birthDate'?appointmentBirthDate(appointment[field]):appointment[field]||''});
  appointmentSelectedPatient={...appointment,id:appointment.patientId||'',patientDocId:appointment.patientId||''};
  appointmentForm.elements.patientSearch.value=appointment.patient||appointment.code||'';
  const status=document.querySelector('#appointmentPatientStatus');status.textContent='Dados do paciente vinculados a este agendamento.';status.className='appointment-patient-status full found';
 }else clearAppointmentPatient();
 syncAppointmentPatientMode();
 if(appointmentAllowsProvisional()&&!selectedAppointmentPatientRegistered()){const status=document.querySelector('#appointmentPatientStatus');status.textContent='Avaliação sem cadastro: código 0. Vincule o cadastro definitivo quando disponível.';status.className='appointment-patient-status full'}
 appointmentDialog.showModal();hideAppointmentTreatmentOptions();setTimeout(()=>{if(appointmentAllowsProvisional()&&!selectedAppointmentPatientRegistered())appointmentForm.elements.patient.focus();else appointmentForm.elements.patientSearch.focus()},50)
}
appointmentForm.elements.patient.addEventListener('input',()=>{
 if(!appointmentAllowsProvisional()||appointmentForm.elements.patient.readOnly)return;
 clearTimeout(appointmentCodeTimer);appointmentPatientSearchVersion++;appointmentSelectedPatient=null;appointmentForm.elements.patientId.value='';appointmentForm.elements.code.value='0';
 appointmentPatientResults.replaceChildren();appointmentPatientResults.hidden=true;
 if(appointmentForm.elements.patient.value.trim())appointmentCodeTimer=setTimeout(()=>findAppointmentPatient(false,true),300);
});
appointmentForm.elements.patientSearch.addEventListener('input',()=>{
 appointmentPatientSearchVersion++;appointmentPatientResults.replaceChildren();appointmentPatientResults.hidden=true;
 clearAppointmentPatient('Pesquisando paciente...');
 clearTimeout(appointmentCodeTimer);appointmentCodeTimer=setTimeout(()=>findAppointmentPatient(),350);
});
appointmentForm.elements.patientSearch.addEventListener('keydown',event=>{
 if(event.key==='Enter'){event.preventDefault();if(!appointmentSelectedPatient)void findAppointmentPatient()}
 if(event.key==='ArrowDown'&&!appointmentPatientResults.hidden){event.preventDefault();appointmentPatientResults.querySelector('button')?.focus()}
});
appointmentDialog.addEventListener('close',()=>{
 clearTimeout(appointmentCodeTimer);appointmentPatientSearchVersion++;appointmentPatientDirectory=null;
 appointmentPatientResults.replaceChildren();appointmentPatientResults.hidden=true;
});
const appointmentAgreementInput=appointmentForm.elements.agreement;
const appointmentAgreementResults=document.querySelector('#appointmentAgreementResults');
function hideAppointmentAgreementOptions(){appointmentAgreementResults.hidden=true;appointmentAgreementInput.setAttribute('aria-expanded','false')}
function renderAppointmentAgreementOptions(){
 const term=normalizedLookup(appointmentAgreementInput.value).trim();
 const matches=agreementValues().filter(item=>!term||normalizedLookup(item.label).includes(term)||normalizedLookup(item.value).includes(term));
 appointmentAgreementResults.replaceChildren();
 for(const item of matches){const button=document.createElement('button');button.type='button';button.textContent=item.label;button.addEventListener('mousedown',event=>event.preventDefault());button.addEventListener('click',()=>{appointmentAgreementInput.value=item.value;appointmentAgreementInput.setCustomValidity('');appointmentAgreementInput.focus();hideAppointmentAgreementOptions()});appointmentAgreementResults.append(button)}
 if(!matches.length){const empty=document.createElement('p');empty.textContent='Nenhum convênio encontrado. Informe o convênio ou Particular.';appointmentAgreementResults.append(empty)}
 appointmentAgreementResults.hidden=false;appointmentAgreementInput.setAttribute('aria-expanded','true');
}
for(const event of ['focus','click','input'])appointmentAgreementInput.addEventListener(event,renderAppointmentAgreementOptions);
appointmentAgreementInput.addEventListener('keydown',event=>{if(event.key==='Escape'&&!appointmentAgreementResults.hidden){event.preventDefault();event.stopPropagation();hideAppointmentAgreementOptions()}if(event.key==='ArrowDown'&&!appointmentAgreementResults.hidden){event.preventDefault();appointmentAgreementResults.querySelector('button')?.focus()}if(event.key==='Enter'&&!appointmentAgreementResults.hidden){event.preventDefault();appointmentAgreementResults.querySelector('button')?.click()}});
appointmentForm.elements.patient.addEventListener('keydown',event=>{if(event.key==='ArrowDown'&&!appointmentPatientResults.hidden){event.preventDefault();appointmentPatientResults.querySelector('button')?.focus()}if(event.key==='Escape'&&!appointmentPatientResults.hidden){event.preventDefault();event.stopPropagation();appointmentPatientSearchVersion++;appointmentPatientResults.hidden=true}});
document.addEventListener('click',event=>{if(!event.target.closest('.appointment-agreement-picker'))hideAppointmentAgreementOptions()});
appointmentDialog.addEventListener('close',hideAppointmentAgreementOptions);

function sameDay(a,b){return a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate()}
function longDate(date){const value=new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(date);return value.charAt(0).toUpperCase()+value.slice(1)}
function dateKey(date){const year=date.getFullYear();const month=String(date.getMonth()+1).padStart(2,'0');const day=String(date.getDate()).padStart(2,'0');return `${year}-${month}-${day}`}
function updateSelectedDate(){document.querySelectorAll('[data-selected-date]').forEach(element=>element.textContent=longDate(selectedDate))}

let calendarLocksStop=null,calendarLocksScope='',calendarLockRecords=[];
function clearCalendarLocks(){calendarLocksStop?.();calendarLocksStop=null;calendarLocksScope='';calendarLockRecords=[];paintCalendarLocks()}
function paintCalendarLocks(){
 const name=document.querySelector('#agendaProfessional')?.value,profile=therapists.find(item=>item.name===name);
 for(const button of document.querySelectorAll('#calendarDays button[data-date]')){
  const records=calendarLockRecords.filter(item=>item.date===button.dataset.date&&!item.cancelled&&item.locked!==false);
  const times=profile?agendaTimes(profile):[],columns=profile?(isListAgenda(profile)?1:agendaColumnCount(profile)):1;
  const locked=Boolean(times.length&&records.some(item=>item.locked===true)&&times.every(time=>Array.from({length:columns},(_,index)=>index+1).every(column=>records.some(item=>item.time===time&&Number(item.column)===column&&(item.locked===true||item.patient)))));
  button.classList.toggle('day-fully-locked',locked);button.title=locked?'Dia travado — '+name:'';
  const base=button.dataset.dateLabel;button.setAttribute('aria-label',base+(locked?' — dia travado':''));
 }
}
function connectCalendarLocks(){
 const uid=auth.currentUser?.uid,name=document.querySelector('#agendaProfessional')?.value;
 if(!uid||!name||normalizedRole()==='profissional'){if(calendarLocksScope)clearCalendarLocks();return}
 const start=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),1);start.setDate(1-start.getDay());const end=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,0);end.setDate(end.getDate()+6-end.getDay());
 const first=dateKey(start),last=dateKey(end),scope=JSON.stringify([uid,name,first,last]);
 if(scope===calendarLocksScope){paintCalendarLocks();return}
 calendarLocksStop?.();calendarLocksScope=scope;calendarLockRecords=[];paintCalendarLocks();
 const names=new Set(professionalStoredNames(name));
 calendarLocksStop=onSnapshot(query(collection(db,'agendamentos'),where('date','>=',first),where('date','<=',last)),snapshot=>{
  if(calendarLocksScope!==scope||auth.currentUser?.uid!==uid)return;
  calendarLockRecords=snapshot.docs.map(item=>({id:item.id,...item.data()})).filter(item=>names.has(item.professional));paintCalendarLocks();
 },error=>{if(calendarLocksScope!==scope)return;calendarLockRecords=[];paintCalendarLocks();console.warn('Dias travados indisponíveis:',error.code||error.message)});
}

function renderCalendar(){
 const root=document.querySelector('#calendarDays');const title=document.querySelector('#calendarTitle');const today=new Date();
 title.textContent=new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric'}).format(calendarMonth).replace(/^./,letter=>letter.toUpperCase());root.innerHTML='';
 const firstCell=new Date(calendarMonth);firstCell.setDate(1-firstCell.getDay());
 const daysInMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,0).getDate();
 const visibleCells=Math.ceil((calendarMonth.getDay()+daysInMonth)/7)*7;
 for(let offset=0;offset<visibleCells;offset++){
  const date=new Date(firstCell);date.setDate(firstCell.getDate()+offset);const button=document.createElement('button');button.type='button';button.textContent=date.getDate();button.setAttribute('aria-label',longDate(date));button.dataset.date=dateKey(date);button.dataset.dateLabel=longDate(date);
  if(date.getMonth()!==calendarMonth.getMonth())button.classList.add('muted');if(sameDay(date,today))button.classList.add('today');if(sameDay(date,selectedDate))button.classList.add('selected');
  button.addEventListener('click',()=>{selectedDate=new Date(date);calendarMonth=new Date(date.getFullYear(),date.getMonth(),1);updateSelectedDate();renderCalendar();connectAppointments()});root.append(button);
 }
 connectCalendarLocks();
}
function addBusinessDays(start,days){const date=new Date(start);let added=0;while(added<days){date.setDate(date.getDate()+1);if(date.getDay()!==0&&date.getDay()!==6)added++}return date}
function brDate(date){return new Intl.DateTimeFormat('pt-BR').format(date)}
function showToast(message,type='info',duration=4200){
 const toast=document.querySelector('#toast');toast.textContent=message;toast.className='toast '+type;
 try{if(typeof toast.showPopover==='function'&&!toast.matches(':popover-open'))toast.showPopover()}catch(error){}
 requestAnimationFrame(()=>toast.classList.add('show'));clearTimeout(showToast.timer);
 showToast.timer=setTimeout(()=>{toast.classList.remove('show');setTimeout(()=>{try{if(typeof toast.hidePopover==='function'&&toast.matches(':popover-open'))toast.hidePopover()}catch(error){}},220)},duration)
}
function firebasePatientError(error){
 const code=String(error?.code||'');
 if(code.includes('permission-denied'))return 'Cadastro não autorizado pelo Firebase. Publique as regras da coleção pacientes no Firestore.';
 if(code.includes('unavailable'))return 'Firebase indisponível no momento. Verifique a conexão e tente novamente.';
 if(code.includes('unauthenticated'))return 'Sua sessão expirou. Entre novamente para cadastrar o paciente.';
 return 'Não foi possível cadastrar o paciente'+(code?' ('+code.replace('firestore/','')+')':'')+'.'
}
function maskBirthDate(value){
 const digits=String(value||'').replace(/\D/g,'').slice(0,8);
 return [digits.slice(0,2),digits.slice(2,4),digits.slice(4,8)].filter(Boolean).join('/')
}
function birthDateToIso(value){
 const text=String(value||'').trim();if(!text)return '';
 const match=text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);if(!match)return null;
 const day=Number(match[1]),month=Number(match[2]),year=Number(match[3]);const date=new Date(Date.UTC(year,month-1,day));
 if(date.getUTCFullYear()!==year||date.getUTCMonth()!==month-1||date.getUTCDate()!==day)return null;
 return `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`
}
function setConnection(online,message){document.querySelector('#connectionStatus').textContent=message;document.querySelector('#connectionDot').style.background=online?'#20a36d':'#c88313'}
async function hashText(value){const bytes=new TextEncoder().encode(value);const digest=await crypto.subtle.digest('SHA-256',bytes);return [...new Uint8Array(digest)].map(byte=>byte.toString(16).padStart(2,'0')).join('')}
const dialog=document.querySelector('#requestDialog');
function normalizePatientRecord(item){return patientData(item)}
function requestPatientKey(item){if(!hasPermanentPatientCode(item.code)&&!item.patientId&&!item.patientDocId&&item.evaluationAppointmentId)return 'evaluation:'+item.evaluationAppointmentId;return String((hasPermanentPatientCode(item.code)?item.code:null)||item.patientId||item.patientDocId||item.cpf||item.rg||item.patient||'').trim().toLowerCase()}
function patientSearchValues(item){return[item.patient,item.socialName,item.code,item.medicalRecord,item.birthDate,item.birthDate?.split('-').reverse().join('/'),item.phone,item.secondaryPhone,item.commercialPhone,item.additionalPhone,item.contactName,item.contactPhone,item.email,item.email2,item.email3,item.cpf,item.rg,item.cns,item.insuranceCard,item.agreement,item.insuranceDoctor,item.address,item.city].filter(Boolean).map(value=>String(value).toLowerCase())}
function renderRequestPatientResults(){
 const input=document.querySelector('#requestPatientSearch');const root=document.querySelector('#requestPatientResults');root.hidden=false;const term=input.value.trim().toLowerCase();const digits=term.replace(/\D/g,'');root.innerHTML='';
 if(!term){root.innerHTML='<p>Digite uma informação para localizar o paciente.</p>';return}
 const found=requestPatientPool.filter(item=>patientSearchValues(item).some(value=>value.includes(term)||(digits&&value.replace(/\D/g,'').includes(digits)))).slice(0,20);
 if(!found.length){root.innerHTML='<p>Nenhum paciente encontrado nos cadastros.</p>';return}
 found.forEach(patient=>{const button=document.createElement('button');button.type='button';const name=document.createElement('strong');name.textContent=patient.patient||'Paciente sem nome';markEvaluationPatient(name,patient,evaluationPatientRecords);const details=document.createElement('span');details.textContent=`Código: ${patient.code||'—'} • Nascimento: ${patient.birthDate?patient.birthDate.split('-').reverse().join('/'):'—'} • CPF: ${patient.cpf||'—'}`;if(evaluationPatientLabel(patient))details.textContent+=' • '+evaluationPatientLabel(patient);button.append(name,details);button.addEventListener('click',()=>selectRequestPatient(patient));root.append(button)})
}
function selectRequestPatient(patient){
 if(patient.provisionalPatient&&!patient.patientId&&!patient.patientDocId){showToast('Conclua o cadastro definitivo deste paciente de Avaliação antes de solicitar o relatório.','warning');return}
 const form=document.querySelector('#requestForm');['patient','code','birthDate','phone','cpf','rg','insuranceCard','agreement'].forEach(field=>{form.elements[field].value=patient[field]||''});
 document.querySelector('#requestPatientSearch').value='';document.querySelector('#requestPatientResults').innerHTML='';
 const selected=document.querySelector('#requestSelectedPatient');selected.hidden=false;selected.innerHTML='';const title=document.createElement('strong');title.textContent='Paciente selecionado: '+(patient.patient||'');markEvaluationPatient(title,patient,evaluationPatientRecords);const details=document.createElement('span');details.textContent=`Código: ${patient.code||'—'} • Convênio: ${patient.agreement||'—'} • Carteirinha: ${patient.insuranceCard||'—'}`;selected.append(title,details)
}
async function loadRequestPatients(){
 const root=document.querySelector('#requestPatientResults');root.innerHTML='<p>Carregando cadastros...</p>';
 try{
  const [patientSnapshot,appointmentSnapshot]=await Promise.all([getDocs(collection(db,'pacientes')),getDocs(collection(db,'agendamentos'))]);
  const allAppointments=appointmentSnapshot.docs.map(item=>({id:item.id,...item.data()})),evaluationRecords=allAppointments.filter(item=>item.patient&&!item.cancelled&&isEvaluationAppointment(item));
  const map=new Map();patientSnapshot.docs.forEach(item=>{const patient={...item.data(),patientDocId:item.id};map.set(requestPatientKey(patient),patient)});
  [...reports,...allAppointments.filter(item=>item.patient&&!item.cancelled&&!isEvaluationAppointment(item))].forEach(item=>{const patient=normalizePatientRecord(item),key=requestPatientKey(patient);if(key&&!map.has(key))map.set(key,patient)});
  requestPatientPool=mergeEvaluationPatients([...map.values()],evaluationRecords).sort((a,b)=>(a.patient||'').localeCompare(b.patient||'','pt-BR'));renderRequestPatientResults();
 }catch(error){console.error(error);root.innerHTML='<p>Não foi possível carregar os cadastros.</p>'}
}
function updateRequestDueDate(){
 const form=document.querySelector('#requestForm');const days=Math.min(5,Math.max(3,Number(form.elements.deadlineDays?.value)||3));
 form.elements.dueDate.value=brDate(addBusinessDays(selectedDate,days))
}
function openDialog(){
 if(!canCreateReportRequest()){showToast('Seu cargo pode confeccionar relatórios, mas não criar novos pedidos.');return}
 const form=document.querySelector('#requestForm');form.reset();form.elements.deadlineDays.value='3';updateRequestDueDate();document.querySelector('#requestSelectedPatient').hidden=true;document.querySelector('#requestSelectedPatient').innerHTML='';document.querySelector('#requestPatientSearch').value='';dialog.showModal();loadRequestPatients();setTimeout(()=>document.querySelector('#requestPatientSearch').focus(),50)
}
document.querySelectorAll('#newRequest,#newRequestTop').forEach(b=>b.addEventListener('click',openDialog));
document.querySelectorAll('#closeDialog,#cancelDialog').forEach(b=>b.addEventListener('click',()=>dialog.close()));
document.querySelector('#requestPatientSearch').addEventListener('input',renderRequestPatientResults);
document.querySelector('#requestDeadlineDays').addEventListener('change',updateRequestDueDate);
const patientRegistrationDialog=document.querySelector('#patientRegistrationDialog');
const patientRegistrationForm=document.querySelector('#patientRegistrationForm');
const patientAgreement=patientRegistrationForm.elements.agreement;
const patientInsuranceCard=patientRegistrationForm.elements.insuranceCard;
const patientInsuranceCardLabel=document.querySelector('#patientInsuranceCardLabel');
const patientProfileFields=['patient','code','socialName','medicalRecord','sex','sexualOrientation','maritalStatus','raceColor','referral','riskClassification','phoneType','phone','secondaryPhoneType','secondaryPhone','commercialPhoneType','commercialPhone','additionalPhoneType','additionalPhone','contactName','contactPhone','email','email2','email3','cpf','rg','zipCode','address','addressNumber','addressComplement','district','city','state','birthplace','nationality','profession','spouse','fatherName','motherName','patientType','agreement','insurancePlan','insuranceCard','insuranceValidity','insuranceDoctor','cns','company','lastVisit','lastVisitDescription','observations','additionalData','agreementsNotes'];
function formText(data,name){return String(data.get(name)||'').trim()}
function calculatePatientAge(iso){
 if(!iso)return'';const birth=new Date(iso+'T12:00:00');if(Number.isNaN(birth.getTime()))return'';
 const today=new Date();let age=today.getFullYear()-birth.getFullYear();const before=today.getMonth()<birth.getMonth()||(today.getMonth()===birth.getMonth()&&today.getDate()<birth.getDate());if(before)age--;return age>=0?String(age):''
}
function refreshPatientAge(){
 const iso=birthDateToIso(patientRegistrationForm.elements.birthDate.value);
 patientRegistrationForm.elements.age.value=iso?calculatePatientAge(iso):''
}
function syncPatientInsuranceCard(){
 const particular=patientAgreement.value.toUpperCase().startsWith('PARTICULAR');patientInsuranceCard.disabled=particular;
 patientInsuranceCardLabel.classList.toggle('field-disabled',particular);
 if(particular){patientInsuranceCard.value='';patientInsuranceCard.placeholder='Não se aplica a paciente particular'}else patientInsuranceCard.placeholder='Número da carteirinha'
}
function setPatientFormTab(tab='cadastro'){
 document.querySelectorAll('[data-patient-tab]').forEach(button=>{const active=button.dataset.patientTab===tab;button.classList.toggle('active',active);button.setAttribute('aria-selected',String(active))});
 document.querySelectorAll('[data-patient-panel]').forEach(panel=>{panel.hidden=panel.dataset.patientPanel!==tab})
}
document.querySelectorAll('[data-patient-tab]').forEach(button=>button.addEventListener('click',()=>setPatientFormTab(button.dataset.patientTab)));
function setPatientNoteTab(tab='observations'){
 document.querySelectorAll('[data-patient-note-tab]').forEach(button=>{const active=button.dataset.patientNoteTab===tab;button.classList.toggle('active',active);button.setAttribute('aria-selected',String(active))});
 document.querySelectorAll('[data-patient-note-panel]').forEach(panel=>{panel.hidden=panel.dataset.patientNotePanel!==tab})
}
document.querySelectorAll('[data-patient-note-tab]').forEach(button=>button.addEventListener('click',()=>setPatientNoteTab(button.dataset.patientNoteTab)));
function openPatientRegistration(patient=null,selectAfterSave=false){
 patientRegistrationForm.reset();setPatientFormTab('cadastro');setPatientNoteTab('observations');hideAgreementDropdown();setCepStatus('');selectPatientAfterRegistration=selectAfterSave;
 patientRegistrationForm.elements.patientId.value=(patient?.provisionalPatient||(!patient?.patientDocId&&!patient?.patientId&&/^0+$/.test(String(patient?.code||''))))?'':patient?.patientDocId||patient?.id||'';
 patientProfileFields.forEach(field=>{if(patientRegistrationForm.elements[field])patientRegistrationForm.elements[field].value=patient?.[field]||''});
 patientRegistrationForm.elements.birthDate.value=patient?.birthDate?patient.birthDate.split('-').reverse().join('/'):'';
 if(!patient)patientRegistrationForm.elements.agreement.value='Particular';
 agreementSearch.dataset.defaultParticular=String(!patient);
 hideProfessionDropdown();
 refreshPatientAge();
 const editing=Boolean(patientRegistrationForm.elements.patientId.value);
 document.querySelector('#patientRegistrationTitle').textContent=editing?'Editar ficha do paciente':'Cadastrar paciente';
 document.querySelector('#patientRegistrationSubmit').textContent=editing?'Salvar alterações':'Salvar e selecionar';
 syncPatientInsuranceCard();patientRegistrationDialog.showModal();setTimeout(()=>patientRegistrationForm.elements.patient.focus(),50)
}
document.querySelector('#openPatientRegistration').addEventListener('click',()=>openPatientRegistration(null,true));
document.querySelectorAll('#closePatientRegistration,#cancelPatientRegistration').forEach(button=>button.addEventListener('click',()=>patientRegistrationDialog.close()));
patientAgreement.addEventListener('input',syncPatientInsuranceCard);
patientAgreement.addEventListener('change',syncPatientInsuranceCard);
patientAgreement.addEventListener('click',()=>{try{patientAgreement.showPicker?.()}catch(error){}});
patientRegistrationForm.elements.birthDate.addEventListener('input',event=>{event.target.value=maskBirthDate(event.target.value);refreshPatientAge()});
patientRegistrationForm.addEventListener('submit',async event=>{
 event.preventDefault();const form=event.currentTarget;const data=new FormData(form);const submit=form.querySelector('[type="submit"]');const patientId=formText(data,'patientId');
 const birthDate=birthDateToIso(data.get('birthDate'));
 if(!birthDate){showToast('Digite uma data de nascimento válida no formato dd/mm/aaaa.','warning');form.elements.birthDate.focus();return}
 let code=formText(data,'code');
 if(!hasPermanentPatientCode(code))code=String(Date.now()).slice(-6);
 const patient={patient:formText(data,'patient'),code,birthDate};
 patientProfileFields.filter(field=>!['patient','code'].includes(field)).forEach(field=>{patient[field]=formText(data,field)});
 patient.agreement=patient.agreement||'Particular';
 patient.insuranceCard=patient.agreement.toUpperCase().startsWith('PARTICULAR')?'':patient.insuranceCard;
 if(!patient.patient||!patient.agreement){showToast('Preencha nome, data de nascimento e convênio.','warning');return}
 submit.disabled=true;submit.textContent='Verificando código...';
 try{
  let duplicateSnapshot=await getDocs(query(collection(db,'pacientes'),where('code','==',patient.code)));
  let duplicate=duplicateSnapshot.docs.find(item=>item.id!==patientId);
  if(duplicate&&hasPermanentPatientCode(formText(data,'code'))){showToast('Paciente já possui cadastro com este código.','warning',5600);return}
  while(duplicate&&!hasPermanentPatientCode(formText(data,'code'))){
   patient.code=String(Math.floor(100000+Math.random()*900000));
   duplicateSnapshot=await getDocs(query(collection(db,'pacientes'),where('code','==',patient.code)));duplicate=duplicateSnapshot.docs.find(item=>item.id!==patientId)
  }
  submit.textContent='Salvando...';
  let referenceId=patientId;
  if(patientId)await updateDoc(doc(db,'pacientes',patientId),{...patient,active:true,updatedAt:serverTimestamp(),updatedBy:auth.currentUser?.uid||''});
  else{const reference=await addDoc(collection(db,'pacientes'),{...patient,active:true,createdAt:serverTimestamp(),createdBy:auth.currentUser?.uid||'',updatedAt:serverTimestamp()});referenceId=reference.id}
  const saved={patientDocId:referenceId,id:referenceId,...patient};
  let riskSynced=true;try{await syncPatientRiskAppointments(saved)}catch(error){riskSynced=false;console.error('Classificação salva; atualização das agendas pendente:',error)}
  requestPatientPool=requestPatientPool.filter(item=>(item.patientDocId||item.id)!==referenceId);requestPatientPool.push(saved);requestPatientPool.sort((a,b)=>(a.patient||'').localeCompare(b.patient||'','pt-BR'));
  patientDirectoryPool=patientDirectoryPool.filter(item=>item.patientDocId!==referenceId);patientDirectoryPool.push(saved);patientDirectoryPool.sort((a,b)=>(a.patient||'').localeCompare(b.patient||'','pt-BR'));
  activePatientRecord=saved;patientRegistrationDialog.close();
  if(selectPatientAfterRegistration)selectRequestPatient(saved);else renderPatientSearch();
  showToast(riskSynced?(patientId?'Ficha do paciente atualizada.':'Paciente cadastrado com o código '+patient.code+'.'):'Ficha salva. Não foi possível atualizar a cor em todas as agendas; salve novamente para tentar. ',riskSynced?'success':'warning')
 }catch(error){console.error(error);showToast(firebasePatientError(error),'error',7200)}
 finally{submit.disabled=false;submit.textContent=patientId?'Salvar alterações':'Salvar e selecionar'}
});
document.querySelectorAll('[name="purpose"]').forEach(r=>r.addEventListener('change',()=>{const field=document.querySelector('#otherPurpose');field.disabled=r.value!=='Outro';if(!field.disabled)field.focus()}));
document.querySelector('#requestForm').addEventListener('submit',async e=>{
 e.preventDefault();const form=e.currentTarget;const data=new FormData(form);const submit=form.querySelector('[type="submit"]');
 if(!String(data.get('patient')||'').trim()){showToast('Pesquise e selecione o cadastro do paciente.');document.querySelector('#requestPatientSearch').focus();return}
 const sessionStart=String(data.get('sessionStart')||'');const sessionEnd=String(data.get('sessionEnd')||'');
 if(sessionStart&&sessionEnd&&sessionEnd<sessionStart){showToast('A data final das sessões não pode ser anterior à data inicial.');form.elements.sessionEnd.focus();return}
 const report={patient:data.get('patient').trim(),code:data.get('code').trim(),birthDate:data.get('birthDate'),phone:data.get('phone').trim(),cpf:data.get('cpf').trim(),rg:data.get('rg').trim(),insuranceCard:data.get('insuranceCard').trim(),agreement:data.get('agreement'),purpose:data.get('purpose')==='Outro'?(data.get('otherPurpose').trim()||'Outro'):data.get('purpose'),therapist:data.get('therapist'),requestDate:dateKey(selectedDate),deadlineBusinessDays:Number(data.get('deadlineDays')),due:data.get('dueDate'),sessionCount:Number(data.get('sessionCount')),sessionStart,sessionEnd,status:'aguardando',createdAt:serverTimestamp(),updatedAt:serverTimestamp()};
 submit.disabled=true;submit.textContent='Enviando...';
 try{await addDoc(collection(db,'relatorios'),report);form.reset();dialog.close();showToast('Solicitação salva no APFlow.')}catch(error){console.error(error);showToast('Não foi possível salvar. Ative o Firestore e confira as regras.')}finally{submit.disabled=false;submit.textContent='Enviar pedido'}
});
Object.values(filters).forEach(el=>el.addEventListener('input',render));
document.querySelectorAll('[data-report-professional]').forEach(input=>input.addEventListener('input',render));
filters.therapist.addEventListener('change',()=>{if(document.querySelector('.tool[data-view].active')?.dataset.view==='agendas')document.querySelector('#agendaProfessional').value=filters.therapist.value});
document.querySelector('#clearFilters').addEventListener('click',()=>{Object.values(filters).forEach(el=>el.value='');render()});
document.querySelectorAll('.metric').forEach(metric=>metric.addEventListener('click',()=>{document.querySelectorAll('.metric').forEach(m=>m.classList.remove('selected'));metric.classList.add('selected');const lane=document.querySelector(`.lane[data-status="${metric.dataset.filter}"]`);if(lane)lane.scrollIntoView({behavior:'smooth',block:'nearest',inline:'center'})}));
document.querySelectorAll('.tool[data-view]').forEach(tool=>tool.addEventListener('click',()=>switchPage(tool.dataset.view)));
const filterDialog=document.querySelector('#filterDialog');
document.querySelectorAll('.header-filter').forEach(button=>button.addEventListener('click',()=>{const current=document.querySelector('.tool[data-view].active')?.dataset.view||'relatorio';const titles={inicio:'Filtrar visão geral',agendas:'Filtrar agendas',relatorio:'Filtrar relatórios',financeiro:'Filtrar financeiro'};document.querySelector('#filterTitle').textContent=titles[current];filterDialog.showModal()}));
document.querySelector('#previousMonth').addEventListener('click',()=>{calendarMonth.setMonth(calendarMonth.getMonth()-1);renderCalendar()});
document.querySelector('#nextMonth').addEventListener('click',()=>{calendarMonth.setMonth(calendarMonth.getMonth()+1);renderCalendar()});
document.querySelector('#todayButton').addEventListener('click',()=>{selectedDate=new Date();calendarMonth=new Date(selectedDate.getFullYear(),selectedDate.getMonth(),1);updateSelectedDate();renderCalendar();connectAppointments()});
document.querySelector('#agendaProfessional').addEventListener('change',connectAppointments);
document.querySelectorAll('[data-agenda-action]').forEach(button=>button.addEventListener('click',()=>{
 const action=button.dataset.agendaAction;
 if(action==='imprimir'){toggleAgendaPrintMenu();return}
 if(action==='localizar'){openPatientSearch();return}
 if(action==='cadastro'&&selectedAgendaAppointment){
  const patient={...selectedAgendaAppointment};selectedAgendaAppointment=null;openPatientRecord(patient);resetAgendaMode();return
 }
 if(action==='travar-dia'){
  if(!document.querySelector('#agendaProfessional').value){showToast('Selecione primeiro um profissional.');return}
  const locked=appointments.filter(item=>item.locked===true&&item.locked!==false).length;document.querySelector('#dayLockDescription').textContent='Agenda de '+document.querySelector('#agendaProfessional').value+': '+locked+' célula(s) travada(s).';document.querySelector('#dayLockDialog').showModal();return
 }
 if(['agendar','desmarcar','remarcar','encaixar','confirmar','travar','destravar','cadastro','visualizacao','cobranca'].includes(action)){
  if(!document.querySelector('#agendaProfessional').value){showToast('Selecione primeiro um profissional.');return}
  setAgendaMode(action);return
 }
 showToast(button.textContent.trim()+': função em preparação.')
}));
const portalDialog=document.querySelector('#portalDialog');
function openPortalEditor(portal=null){
 const form=document.querySelector('#portalForm');form.reset();
 form.elements.portalId.value=portal&&!portal.isDefault?portal.id:'';
 form.elements.sourceDefault.value=portal?.isDefault?'true':'';
 form.elements.name.value=portal?.name||'';
 form.elements.url.value=portal?.url||'';
 form.elements.iconUrl.value=portal?.iconUrl||'';
 form.elements.openMode.value=portal?.openMode||'internal';
 const editing=Boolean(portal);
 document.querySelector('#portalDialogTitle').textContent=editing?'Editar portal de autorização':'Adicionar portal de autorização';
 document.querySelector('#portalSubmitButton').textContent=editing?'Salvar alterações':'Salvar portal';
 portalDialog.showModal();
 setTimeout(()=>form.elements[editing?'openMode':'name'].focus(),40)
}
document.querySelector('#addPortalButton').addEventListener('click',()=>openPortalEditor());
document.querySelectorAll('#closePortalDialog,#cancelPortal').forEach(button=>button.addEventListener('click',()=>portalDialog.close()));
document.querySelector('#portalForm').addEventListener('submit',async event=>{
 event.preventDefault();const form=event.currentTarget;const data=new FormData(form);const button=form.querySelector('[type="submit"]');const portalId=String(data.get('portalId')||'');const editing=Boolean(portalId||data.get('sourceDefault'));button.disabled=true;
 try{
  const url=normalizePortalUrl(data.get('url').trim());const rawIcon=data.get('iconUrl').trim();const iconUrl=rawIcon?normalizePortalUrl(rawIcon):'';
  const payload={name:data.get('name').trim(),url,iconUrl,openMode:data.get('openMode'),active:true,updatedAt:serverTimestamp(),updatedBy:auth.currentUser.uid};
  if(portalId)await updateDoc(doc(db,'portais',portalId),payload);
  else await addDoc(collection(db,'portais'),{...payload,order:Date.now(),createdAt:serverTimestamp(),createdBy:auth.currentUser.uid});
  form.reset();portalDialog.close();showToast(editing?'Autorizador atualizado.':'Portal adicionado às Autorizações.');
 }catch(error){console.error(error);showToast(error.message||'Não foi possível salvar o portal.')}finally{button.disabled=false;button.textContent=editing?'Salvar alterações':'Salvar portal'}
});
document.querySelector('#openPortalExternal').addEventListener('click',()=>{if(currentPortalUrl)window.open(currentPortalUrl,'_blank','noopener,noreferrer')});
document.querySelector('#closeInternalBrowser').addEventListener('click',()=>{document.querySelector('#authorizationFrame').src='about:blank';document.querySelector('#internalBrowser').hidden=true;currentPortalUrl='';document.querySelectorAll('.authorization-card').forEach(card=>card.classList.remove('active'))});
function patientData(record){
 if(!record.patientId&&!record.patientDocId&&/^0+$/.test(String(record.code||'')))return {...record};
 const match=reports.find(item=>(record.code&&String(item.code)===String(record.code))||(!record.code&&item.patient?.toLowerCase()===record.patient?.toLowerCase()));return{...(match||{}),...record};
}
async function resolvePatientRecord(record){
 const patientDocumentId=record.patientDocId||record.patientId||'';
 if(patientDocumentId){
  const snapshot=await getDoc(doc(db,'pacientes',patientDocumentId));
  if(snapshot.exists())return patientData({...record,...snapshot.data(),patientDocId:snapshot.id,id:snapshot.id})
 }
 const code=String(record.code||'').trim();
 if(hasPermanentPatientCode(code)){
  let snapshot=await getDocs(query(collection(db,'pacientes'),where('code','==',code)));
  let item=snapshot.docs[0];
  if(!item){
   const all=await getDocs(collection(db,'pacientes'));
   item=all.docs.find(entry=>String(entry.data().code||'').trim()===code)
  }
  if(item)return patientData({...record,...item.data(),patientDocId:item.id,id:item.id})
 }
 return patientData(record)
}
function patientRecordDate(value){return value?String(value).slice(0,10).split('-').reverse().join('/'):''}
function appendPatientRecordSection(root,title,fields){
 const heading=document.createElement('h3');heading.className='patient-record-section-title';heading.textContent=title;root.append(heading);
 fields.forEach(([label,value])=>{const item=document.createElement('div');const fieldTitle=document.createElement('span');fieldTitle.textContent=label;const content=document.createElement('strong');content.textContent=value||'Não informado';item.append(fieldTitle,content);root.append(item)})
}
function renderFullPatientRecord(patient){
 document.querySelector('#patientRecordTitle').textContent=patient.patient||'Paciente';
 const root=document.querySelector('#patientRecordContent');root.innerHTML='';
 const source=document.querySelector('#patientRegistrationForm .legacy-patient-sheet');
 if(!source){root.innerHTML='<p class="patient-record-loading">Não foi possível montar a ficha do paciente.</p>';return}
 const sheet=source.cloneNode(true);sheet.classList.add('patient-record-readonly-sheet');
 sheet.querySelectorAll('[id]').forEach(element=>element.removeAttribute('id'));
 sheet.querySelectorAll('.patient-agreement-dropdown,.patient-profession-dropdown,datalist,.legacy-cep-control button,.legacy-cep-field small').forEach(element=>element.remove());
 const dateValue=value=>value?String(value).slice(0,10):'';
 sheet.querySelectorAll('input,select,textarea').forEach(control=>{
  const name=control.name;let value=patient?.[name]??'';
  if(name==='birthDate')value=patientRecordDate(patient.birthDate);
  if(name==='age')value=calculatePatientAge(patient.birthDate);
  if(name==='insuranceValidity'||name==='lastVisit')value=dateValue(patient?.[name]);
  if(control.tagName==='SELECT'&&value&&![...control.options].some(option=>option.value===String(value))){const option=document.createElement('option');option.value=String(value);option.textContent=String(value);control.append(option)}
  if(control.tagName==='SELECT'&&!value){const option=document.createElement('option');option.value='';option.textContent='Não informado';control.prepend(option)}
  control.value=String(value||'');
  if(!value&&control.tagName!=='SELECT')control.placeholder='Não informado';
  control.disabled=true;control.removeAttribute('required')
 });
 const noteTabs=[...sheet.querySelectorAll('[data-patient-note-tab]')];const notePanels=[...sheet.querySelectorAll('[data-patient-note-panel]')];
 const activateNote=tab=>{noteTabs.forEach(button=>{const active=button.dataset.patientNoteTab===tab;button.classList.toggle('active',active);button.setAttribute('aria-selected',String(active))});notePanels.forEach(panel=>{panel.hidden=panel.dataset.patientNotePanel!==tab})};
 noteTabs.forEach(button=>{button.disabled=false;button.addEventListener('click',()=>activateNote(button.dataset.patientNoteTab))});
 notePanels.forEach(panel=>{panel.disabled=!patient.patientDocId;panel.addEventListener('input',()=>{patientRecordNotesDirty=true;const save=document.querySelector('#savePatientQuickNotes');save.disabled=false;save.textContent='Salvar ficha *'})});
 activateNote('observations');
 root.append(sheet);
 patientRecordNotesDirty=false;
 const save=document.querySelector('#savePatientQuickNotes');save.disabled=!patient.patientDocId;save.textContent='Salvar ficha';
 const edit=document.querySelector('#editPatientRecord');edit.disabled=!patient.patientDocId;edit.textContent=patient.patientDocId?'Editar cadastro':'Cadastro completo não localizado'
}
async function openPatientRecord(record){
 const root=document.querySelector('#patientRecordContent');document.querySelector('#patientRecordTitle').textContent=record.patient||'Paciente';
 root.innerHTML='<p class="patient-record-loading">Carregando ficha completa...</p>';const edit=document.querySelector('#editPatientRecord');edit.disabled=true;edit.textContent='Carregando...';
 document.querySelector('#patientRecordDialog').showModal();
 try{
  const patient=await resolvePatientRecord(record);activePatientRecord={...patient};renderFullPatientRecord(patient);
  if(!patient.patientDocId)showToast('O agendamento foi encontrado, mas não há uma ficha completa vinculada a este código.','warning',5600)
 }catch(error){
  console.error(error);activePatientRecord=patientData(record);renderFullPatientRecord(activePatientRecord);showToast('Não foi possível carregar a ficha completa do paciente.','error')
 }
}
function appointmentMoment(item){return new Date(`${item.date||'1970-01-01'}T${item.time||'00:00'}:00`)}
function formatAppointmentDate(item){const date=new Date(`${item.date||'1970-01-01'}T12:00:00`);return new Intl.DateTimeFormat('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit',year:'numeric'}).format(date)}
function appendHistoryItems(root,items,emptyMessage){
 root.innerHTML='';if(!items.length){const empty=document.createElement('p');empty.className='history-empty';empty.textContent=emptyMessage;root.append(empty);return}
 items.forEach(item=>{const card=document.createElement('article');card.className='history-item';const main=document.createElement('div');const title=document.createElement('strong');title.textContent=`${formatAppointmentDate(item)} às ${String(item.time||'--:--').replace(':','h')}`;const detail=document.createElement('span');detail.textContent=`${item.professional||'Profissional não informado'} • ${item.treatment||'Tratamento não informado'}`;main.append(title,detail);const status=document.createElement('small');status.className=item.cancelled?'cancelled':item.present?'present':'scheduled';status.textContent=item.rescheduled?'Remarcado':item.cancelled?'Cancelado':item.present?'Compareceu':item.date<attendanceDayKey()?'Sem confirmação de presença':'Agendado — presença não confirmada';card.append(main,status);root.append(card)})
}
async function openAppointmentHistory(record){
 const patient=patientData(record);const dialog=document.querySelector('#appointmentHistoryDialog');document.querySelector('#historyPatientTitle').textContent=patient.patient||'Paciente';document.querySelector('#historyPatientMeta').textContent=`Código: ${patient.code||'não informado'}`;
 ['historyPast','historyMissed','historyFuture'].forEach(id=>document.querySelector('#'+id).innerHTML='<p class="history-empty">Carregando...</p>');dialog.showModal();
 try{
  const searches=[],patientId=patient.patientDocId||patient.patientId||'',code=String(patient.code||'').trim();
  if(patientId)searches.push(getDocs(query(collection(db,'agendamentos'),where('patientId','==',patientId))));
  if(hasPermanentPatientCode(code))searches.push(getDocs(query(collection(db,'agendamentos'),where('code','==',code))));
  const snapshots=await Promise.all(searches),records=new Map();if(record.id)records.set(record.id,{...record});
  snapshots.forEach(snapshot=>snapshot.docs.forEach(item=>{const data=item.data(),otherId=data.patientDocId||data.patientId;if(patientId&&otherId&&patientId!==otherId)return;records.set(item.id,{id:item.id,...data})}));
  const today=attendanceDayKey(),all=[...records.values()].filter(item=>!item.locked).flatMap(item=>[item,...(item.rescheduleHistory||[]).map((previous,index)=>({...item,...previous,id:item.id+'-move-'+index,rescheduled:true,present:false,cancelled:false,rescheduleHistory:[]}))]).sort((a,b)=>appointmentMoment(b)-appointmentMoment(a));
  const missed=all.filter(item=>item.date<today&&!item.present&&!item.cancelled&&!item.rescheduled);
  const past=all.filter(item=>item.rescheduled||item.cancelled||item.date<today&&!missed.includes(item));
  const future=all.filter(item=>item.date>=today&&!item.cancelled&&!item.rescheduled).sort((a,b)=>appointmentMoment(a)-appointmentMoment(b));
  appendHistoryItems(document.querySelector('#historyPast'),past,'Nenhum agendamento passado.');
  appendHistoryItems(document.querySelector('#historyMissed'),missed,'Nenhum atendimento passado sem confirmação.');
  appendHistoryItems(document.querySelector('#historyFuture'),future,'Nenhum agendamento futuro.');
  document.querySelector('#historyPastCount').textContent=past.length;document.querySelector('#historyMissedCount').textContent=missed.length;document.querySelector('#historyFutureCount').textContent=future.length;
 }catch(error){console.error(error);['historyPast','historyMissed','historyFuture'].forEach(id=>document.querySelector('#'+id).innerHTML='<p class="history-empty history-error">Não foi possível carregar os agendamentos.</p>');showToast('Não foi possível carregar o histórico do paciente.')}
}
function patientCandidates(){return patientDirectoryPool}
function renderPatientSearch(){
 const term=document.querySelector('#patientGlobalSearch').value.trim().toLowerCase();const digits=term.replace(/\D/g,'');const root=document.querySelector('#patientSearchResults');root.innerHTML='';
 if(!term){root.innerHTML='<p class="empty-state">Digite o código, nome ou outro dado para pesquisar.</p>';return}
 const found=patientCandidates().filter(item=>{const p=patientData(item);return patientSearchValues(p).some(value=>value.includes(term)||(digits&&value.replace(/\D/g,'').includes(digits)))}).slice(0,50);
 if(!found.length){root.innerHTML='<p class="empty-state">Nenhum paciente encontrado.</p>';return}
 found.forEach(item=>{const p=patientData(item);const button=document.createElement('button');button.type='button';button.className='patient-result';const main=document.createElement('strong');main.textContent=p.patient||'Paciente sem nome';markEvaluationPatient(main,p,evaluationPatientRecords);const detail=document.createElement('span');detail.textContent='Código: '+(p.code||'—')+' • CPF: '+(p.cpf||'—')+' • Telefone: '+(p.phone||'—')+(evaluationPatientLabel(p)?' • '+evaluationPatientLabel(p):'');button.append(main,detail);button.addEventListener('click',()=>{document.querySelector('#patientSearchDialog').close();openPatientRecord(p)});root.append(button)});
}
async function loadPatientDirectory(){
 const snapshot=await getDocs(collection(db,'pacientes'));const evaluationRecords=evaluationPatientRecords;
 const map=new Map();snapshot.docs.forEach(item=>{const patient={patientDocId:item.id,...item.data()};const key=requestPatientKey(patient);if(key)map.set(key,patient)});
 [...reports,...appointments.filter(item=>item.patient&&!isEvaluationAppointment(item))].forEach(item=>{const patient=normalizePatientRecord(item);const key=requestPatientKey(patient);if(key&&!map.has(key))map.set(key,patient)});
 patientDirectoryPool=mergeEvaluationPatients([...map.values()],evaluationRecords).sort((a,b)=>(a.patient||'').localeCompare(b.patient||'','pt-BR'));
}
async function openPatientSearch(){
 const dialog=document.querySelector('#patientSearchDialog');const root=document.querySelector('#patientSearchResults');document.querySelector('#patientGlobalSearch').value='';root.innerHTML='<p class="empty-state">Carregando cadastros...</p>';dialog.showModal();
 try{await loadPatientDirectory();renderPatientSearch()}catch(error){console.error(error);root.innerHTML='<p class="empty-state">Não foi possível carregar os cadastros.</p>';showToast('Não foi possível carregar os pacientes.','error')}
 setTimeout(()=>document.querySelector('#patientGlobalSearch').focus(),50)
}
async function setWholeDayLock(lock){
 const professionalName=document.querySelector('#agendaProfessional').value;const professional=therapists.find(item=>item.name===professionalName);if(!professional)return;
 const columns=isListAgenda(professional)?1:agendaColumnCount(professional);const times=agendaTimes(professional);const active=appointments.filter(item=>item.cancelled!==true&&item.locked!==false);const operations=[];let changes=0;
 if(lock){for(const time of times)for(let column=1;column<=columns;column++){if(active.some(item=>item.time===time&&Number(item.column)===column))continue;const ref=doc(collection(db,'agendamentos'));operations.push(batch=>batch.set(ref,{professional:professionalName,date:dateKey(selectedDate),time,column,locked:true,createdAt:serverTimestamp(),updatedAt:serverTimestamp()}));changes++}}
 else active.filter(item=>item.locked===true).forEach(item=>{operations.push(batch=>batch.update(doc(db,'agendamentos',item.id),{locked:false,updatedAt:serverTimestamp()}));changes++});
 if(!changes){showToast(lock?'Não há células vazias para travar.':'Não há células travadas.');return}
 await commitBatches(operations);document.querySelector('#dayLockDialog').close();resetAgendaMode();showToast(lock?'Todas as células vazias foram travadas.':'Todas as células foram destravadas.');
}
document.querySelector('#scheduleActionForm').addEventListener('submit',async event=>{
 event.preventDefault();if(event.submitter?.id!=='confirmScheduleAction'){document.querySelector('#scheduleActionDialog').close();return}
 const action=pendingScheduleAction;const button=document.querySelector('#confirmScheduleAction');if(!action)return;button.disabled=true;
 try{if(action.type==='desmarcar'){await commitSchedulePatientAction(action);showToast('Agendamento desmarcado e célula liberada.');resetAgendaMode()}else if(action.type==='confirmar'){if(action.appointment.date!==attendanceDayKey()){showToast('A presença deve ser confirmada no dia do atendimento.');return}await commitSchedulePatientAction(action);showToast('Presença do paciente confirmada.');resetAgendaMode()}document.querySelector('#scheduleActionDialog').close();pendingScheduleAction=null}catch(error){console.error(error);showToast('Não foi possível concluir a ação.')}finally{button.disabled=false}
});
document.querySelector('[data-report-action="localizar"]').addEventListener('click',openPatientSearch);
function patientQuickNotesValues(){
 const root=document.querySelector('#patientRecordContent');
 return{
  observations:root.querySelector('[name="observations"]')?.value.trim()||'',
  additionalData:root.querySelector('[name="additionalData"]')?.value.trim()||'',
  agreementsNotes:root.querySelector('[name="agreementsNotes"]')?.value.trim()||''
 }
}
async function savePatientQuickNotes(closeAfter=false){
 if(!activePatientRecord?.patientDocId){showToast('Cadastro-base do paciente não localizado.','warning');return false}
 const button=document.querySelector('#savePatientQuickNotes');const original=button.textContent;button.disabled=true;button.textContent='Salvando...';
 try{
  const notes=patientQuickNotesValues();
  await updateDoc(doc(db,'pacientes',activePatientRecord.patientDocId),{...notes,updatedAt:serverTimestamp(),updatedBy:auth.currentUser?.uid||''});
  activePatientRecord={...activePatientRecord,...notes};patientRecordNotesDirty=false;button.textContent='Ficha salva';showToast('Anotações da ficha salvas.','success');
  if(closeAfter)document.querySelector('#patientRecordDialog').close();
  else setTimeout(()=>{button.textContent='Salvar ficha';button.disabled=false},900);
  return true
 }catch(error){
  console.error(error);showToast('Não foi possível salvar as anotações da ficha.','error');button.disabled=false;button.textContent=original;return false
 }
}
async function closePatientRecordWithCheck(){
 const dialog=document.querySelector('#patientRecordDialog');
 if(!patientRecordNotesDirty){dialog.close();return}
 const saveBeforeClose=confirm('Foram feitas alterações nas anotações da ficha.\n\nClique em OK para salvar antes de fechar.\nClique em Cancelar para fechar sem salvar.');
 if(saveBeforeClose)await savePatientQuickNotes(true);
 else{patientRecordNotesDirty=false;dialog.close()}
}
document.querySelector('#savePatientQuickNotes').addEventListener('click',()=>savePatientQuickNotes(false));
document.querySelector('#editPatientRecord').addEventListener('click',()=>{if(!activePatientRecord?.patientDocId){showToast('Este paciente ainda não possui cadastro-base para editar.','warning');return}document.querySelector('#patientRecordDialog').close();openPatientRegistration(activePatientRecord,false)});
document.querySelector('#patientGlobalSearch').addEventListener('input',renderPatientSearch);
document.querySelector('#closePatientSearch').addEventListener('click',()=>document.querySelector('#patientSearchDialog').close());
document.querySelector('#closePatientRecord').addEventListener('click',closePatientRecordWithCheck);
document.querySelector('#closeAppointmentHistory').addEventListener('click',()=>document.querySelector('#appointmentHistoryDialog').close());
document.querySelectorAll('#closeChargeDialog,#cancelCharge').forEach(button=>button.addEventListener('click',()=>document.querySelector('#chargeDialog').close()));
document.querySelector('#confirmCharge').addEventListener('click',async()=>{if(!pendingChargeAppointment||pendingChargeAppointment.billed)return;const button=document.querySelector('#confirmCharge');button.disabled=true;try{await updateDoc(doc(db,'agendamentos',pendingChargeAppointment.id),{billed:true,billedAt:serverTimestamp(),updatedAt:serverTimestamp()});document.querySelector('#chargeDialog').close();pendingChargeAppointment=null;resetAgendaMode();showToast('Atendimento marcado como cobrado/faturado.')}catch(error){console.error(error);showToast('Não foi possível registrar a cobrança.')}finally{button.disabled=false}});
document.querySelector('#lockWholeDay').addEventListener('click',async()=>{try{await setWholeDayLock(true)}catch(error){console.error(error);showToast('Não foi possível travar o dia.')}});
document.querySelector('#unlockWholeDay').addEventListener('click',async()=>{try{await setWholeDayLock(false)}catch(error){console.error(error);showToast('Não foi possível destravar o dia.')}});
document.querySelectorAll('#closeAppointment,#cancelAppointment').forEach(button=>button.addEventListener('click',()=>appointmentDialog.close()));
appointmentForm.addEventListener('submit',async event=>{
 event.preventDefault();
 if(!appointmentForm.elements.appointmentId.value&&therapists.some(p=>p.active===false&&p.name===document.querySelector('#agendaProfessional').value)){showToast('Reative o profissional para criar novos agendamentos.');return;}
 const allowsProvisional=appointmentAllowsProvisional();
 if(!appointmentSelectedPatient&&!allowsProvisional){const found=await findAppointmentPatient();if(!found){showToast('Pesquise e selecione um paciente cadastrado antes de salvar.','warning');appointmentForm.elements.patientSearch.focus();return}}
 const bookingAgreement=String(appointmentForm.elements.agreement.value||'').trim();
 if(['','nao informado','nao definido','selecione','selecione o convenio'].includes(normalizeTreatmentSearch(bookingAgreement))){showToast('Defina o convênio do paciente antes de salvar. Para atendimento sem convênio, informe Particular.','warning');appointmentForm.elements.agreement.focus();return}
 if(!allowsProvisional&&appointmentSelectedPatient?.provisionalPatient&&!selectedAppointmentPatientRegistered()){showToast('Paciente de Avaliação com código 0: conclua o cadastro definitivo antes de agendar em outro setor.','warning');return}
 const provisional=allowsProvisional&&!selectedAppointmentPatientRegistered();
 if(provisional&&!appointmentForm.elements.patient.value.trim()){showToast('Informe o nome do paciente para reservar a avaliação.','warning');appointmentForm.elements.patient.focus();return}
 if(provisional){clearTimeout(appointmentCodeTimer);appointmentPatientSearchVersion++}

 const data=new FormData(appointmentForm);const id=data.get('appointmentId');const previous=appointments.find(item=>item.id===id);
 const payload={professional:document.querySelector('#agendaProfessional').value,date:dateKey(selectedDate),time:data.get('time'),column:Number(data.get('column')),patient:data.get('patient').trim(),patientId:provisional?'':data.get('patientId')||appointmentSelectedPatient?.patientDocId||appointmentSelectedPatient?.id||'',code:provisional?'0':data.get('code').trim(),provisionalPatient:provisional,birthDate:provisional?birthDateToIso(data.get('birthDate'))||'':appointmentSelectedPatient?.birthDate||'',agreement:bookingAgreement,treatment:data.get('treatment').trim(),billed:previous?.billed===true,present:previous?.present===true,fit:appointmentContext==='encaixar'||previous?.fit===true,updatedAt:serverTimestamp()};
 payload.evaluationPatient=isEvaluationAppointment(payload)||isEvaluationPatient(appointmentSelectedPatient||{},evaluationPatientRecords)||(previous?.evaluationPatient&&isEvaluationPatient(payload,[previous]))||false;payload.patientCategory=payload.evaluationPatient?'evaluation':'standard';
 payload.riskClassification=riskClassificationFor(appointmentSelectedPatient||previous||{});
 Object.assign(payload,appointmentPatientMetadata(appointmentSelectedPatient||{},previous||{}));
 const button=appointmentForm.querySelector('[type="submit"]');button.disabled=true;
 try{if(id)await updateDoc(doc(db,'agendamentos',id),payload);else await addDoc(collection(db,'agendamentos'),{...payload,createdAt:serverTimestamp()});appointmentDialog.close();showToast(appointmentContext==='encaixar'?'Encaixe salvo.':'Agendamento salvo.');resetAgendaMode()}
 catch(error){console.error(error);showToast('Não foi possível salvar. Publique as regras do Firestore.')}
 finally{button.disabled=false}
});
function connectFirestore(){
 const reportsQuery=query(collection(db,'relatorios'),orderBy('createdAt','desc'));
 onSnapshot(reportsQuery,snapshot=>{
   reports=snapshot.docs.map(item=>({id:item.id,...item.data()})).filter(report=>!['excluido','cancelado'].includes(report.status));
   setConnection(true,'Firebase conectado');render();updateReportReminderButton();showReportDesktopNotification(false);
 },error=>{console.error(error);reports=[];setConnection(false,'Firebase requer configuração');render();showToast('Não foi possível carregar os relatórios.')});
}
const loginScreen=document.querySelector('#loginScreen');
const loginForm=document.querySelector('#loginForm');
const registerForm=document.querySelector('#registerForm');
const switchAuth=document.querySelector('#switchAuth');
const codeInputs=[...document.querySelectorAll('.code-inputs input')];
document.querySelectorAll('.password-toggle').forEach(button=>{
 button.addEventListener('click',()=>{
  const input=button.closest('.password-field')?.querySelector('input');
  if(!input)return;
  const reveal=input.type==='password';input.type=reveal?'text':'password';
  button.classList.toggle('is-hidden',!reveal);
  button.setAttribute('aria-label',reveal?'Ocultar senha':'Mostrar senha');
  button.title=reveal?'Ocultar senha':'Mostrar senha';
 });
});
let registrationInProgress=false;
let authenticatedRoute=null;
let authenticatedWorkspaceUid=null;
let firestoreConnected=false;
let therapistsConnected=false;
let usersConnected=false;

function normalizeEmail(value){return String(value||'').trim().toLowerCase().replace(/[.,;:]+$/,'')}
function internalEmail(username){return `${username.trim().toLowerCase().replace(/[^a-z0-9._-]/g,'')}@apflow.local`}
function loginEmail(identifier){
 const value=normalizeEmail(identifier);
 if(value.includes('@'))return value;
 return internalEmail(value);
}
function passwordCandidates(password){
 const value=String(password||'');
 return [`AP:${value}`,value].filter((candidate,index,list)=>candidate&&list.indexOf(candidate)===index);
}
async function signInCompatible(identifier,password){
 const email=loginEmail(identifier);let lastError;
 for(const candidate of passwordCandidates(password)){
  try{return await signInWithEmailAndPassword(auth,email,candidate)}
  catch(error){lastError=error;if(error?.code!=='auth/invalid-credential'&&error?.code!=='auth/wrong-password')throw error}
 }
 throw lastError;
}
function firebaseMessage(reason){
 const messages={
  'auth/email-already-in-use':'Este usuário já existe. Volte ao login para entrar.',
  'auth/invalid-credential':'Usuário ou senha incorretos.',
  'auth/weak-password':'A senha precisa ter pelo menos 4 caracteres.',
  'auth/invalid-email':'Use um nome de usuário válido.',
  'auth/operation-not-allowed':'Ative o método E-mail/senha no Firebase Authentication.',
  'auth/configuration-not-found':'O Firebase Authentication ainda não foi configurado.',
  'auth/unauthorized-domain':'Este endereço do APFlow precisa ser adicionado aos domínios autorizados do Firebase.',
  'auth/network-request-failed':'Falha de conexão com o Firebase. Confira a internet e tente novamente.',
  'auth/too-many-requests':'Muitas tentativas seguidas. Aguarde alguns minutos.',
  'permission-denied':'A conta foi criada, mas as regras do Firestore precisam ser publicadas.',
  'firestore/permission-denied':'A conta foi criada, mas as regras do Firestore precisam ser publicadas.'
 };
 return messages[reason.code]||`Erro no cadastro (${reason.code||'desconhecido'}).`;
}
function applyAdminPreviewMode(preview){
 if(!currentUserIsAdmin)return;
 adminFunctionsEnabled=!preview;localStorage.setItem('apflow.adminPreview',String(preview));
 document.querySelectorAll('.admin-only').forEach(element=>element.hidden=preview);
 const toggle=document.querySelector('#adminModeToggle');toggle.hidden=false;toggle.textContent=preview?'Retornar ao modo Admin':'Visualizar como usuário comum';toggle.classList.toggle('preview-active',preview);
 const panelButton=document.querySelector('#adminPreviewButton');if(panelButton)panelButton.textContent=preview?'Retornar ao modo Admin':'Ativar modo usuário comum';
 renderPortals();
 if(preview&&document.querySelector('.tool[data-view="administracao"]')?.classList.contains('active'))switchPage('inicio');
 showToast(preview?'Funções administrativas ocultadas.':'Funções administrativas reativadas.');
}
async function welcomeApoioAdmin(user){
 const isCurrent=()=>auth.currentUser?.uid===user.uid&&currentUserIsAdmin&&adminFunctionsEnabled;
 if(user.email?.trim().toLowerCase()!=='apoiofisiofit@gmail.com'||!isCurrent()||!matchMedia('(max-width: 1100px)').matches)return;
 const popup=document.createElement('dialog');
 popup.setAttribute('aria-label','Boas-vindas do Adm Apoio');
 popup.style.cssText='width:min(420px,90vw);padding:24px;border:1px solid #bed0dc;border-radius:14px';
 const message=document.createElement('p');message.style.whiteSpace='pre-line';message.setAttribute('role','status');message.textContent='Bem-vindo, Adm Apoio.';
 const skip=document.createElement('button');skip.type='button';skip.className='primary';skip.textContent='Ir para Agendas';
 popup.append(message,skip);document.body.append(popup);
 const timers=[];
 popup.addEventListener('close',()=>{timers.forEach(clearTimeout);popup.remove();if(isCurrent())switchPage('agendas');});
 skip.onclick=()=>popup.close();popup.showModal();
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const fade=async frames=>{if(!reduced&&popup.open)await message.animate(frames,{duration:240}).finished};
 void fade([{opacity:0},{opacity:1}]);
 const fields=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
 const today=fields.year+'-'+fields.month+'-'+fields.day;
 const [agenda,pending]=await Promise.allSettled([
  getDocs(query(collection(db,'agendamentos'),where('date','==',today))),
  getDocs(query(collection(db,'relatorios'),where('status','in',['aguardando','confeccao'])))
 ]);
 await wait(900);
 if(!popup.open||!isCurrent())return;
 const patients=agenda.status==='fulfilled'?new Set(agenda.value.docs.map(doc=>doc.data()).filter(a=>a.patient&&!a.cancelled&&!a.locked).map(a=>String(a.patientId||(String(a.code||'')!=='0'?a.code:null)||a.patient).trim().toLowerCase())).size:null;
 const total=pending.status==='fulfilled'?pending.value.size:null;
 await fade([{opacity:1},{opacity:0}]);
 if(!popup.open||!isCurrent())return;
 message.textContent=(patients===null?'Total de pacientes indisponível.':`Hoje: ${patients} ${patients===1?'paciente agendado':'pacientes agendados'} em todas as agendas.`)+'\n'+(total===null?'Total de relatórios indisponível.':`${total} ${total===1?'relatório pendente':'relatórios pendentes'} na clínica.`);
 await fade([{opacity:0},{opacity:1}]);
 timers.push(setTimeout(async()=>{await fade([{opacity:1},{opacity:0}]);if(popup.open)popup.close()},3200));
}
async function revealApp(user){
 loginScreen.classList.add('hidden');document.querySelector('.user-area strong').textContent=user.displayName||'Equipe APFlow';setConnection(true,'Firebase conectado');
 if(!firestoreConnected){firestoreConnected=true;connectFirestore()}
 if(!therapistsConnected){therapistsConnected=true;connectProcedures();connectTherapists()}
 connectPortals();
 try{const profile=await getDoc(doc(db,'usuarios',user.uid));if(profile.exists()){currentUserRole=profile.data().role||'equipe';if(currentUserRole==='admin'){currentUserIsAdmin=true;if(user.email?.trim().toLowerCase()==='apoiofisiofit@gmail.com')document.querySelector('.user-area strong').textContent='Adm Apoio';document.querySelector('#adminModeToggle').hidden=false;connectAdminUsers();applyAdminPreviewMode(localStorage.getItem('apflow.adminPreview')==='true');if(adminFunctionsEnabled)switchPage(localStorage.getItem('apflow.activePage')||'inicio',false)}}}catch(error){console.error('Perfil indisponível:',error)}
 applyReportRolePermissions();startReportReminderSchedule();void welcomeApoioAdmin(user).catch(console.error);
}
function showLogin(){loginScreen.classList.remove('hidden');setConnection(false,'Aguardando acesso');setTimeout(()=>loginForm.elements.username.focus(),50)}

codeInputs.forEach((input,index)=>{
 input.addEventListener('input',()=>{input.value=input.value.replace(/[^a-z0-9]/gi,'').toUpperCase();if(input.value&&codeInputs[index+1])codeInputs[index+1].focus()});
 input.addEventListener('keydown',event=>{if(event.key==='Backspace'&&!input.value&&codeInputs[index-1])codeInputs[index-1].focus()});
 input.addEventListener('paste',event=>{event.preventDefault();const pasted=event.clipboardData.getData('text').replace(/[^a-z0-9]/gi,'').toUpperCase().slice(0,6);codeInputs.forEach(field=>field.value='');[...pasted].forEach((char,i)=>{if(codeInputs[i])codeInputs[i].value=char});codeInputs[Math.min(pasted.length,5)].focus()});
});

loginForm.addEventListener('submit',async event=>{
 event.preventDefault();const data=new FormData(loginForm);const button=loginForm.querySelector('[type="submit"]');const error=document.querySelector('#loginError');
 error.textContent='';button.disabled=true;button.textContent='Entrando...';
 try{
   await setPersistence(auth,data.get('remember')?browserLocalPersistence:browserSessionPersistence);
   const credential=await signInCompatible(data.get('username'),data.get('password'));
   await routeAuthenticatedUser(credential.user);
 }catch(reason){error.textContent=firebaseMessage(reason)}
 finally{button.disabled=false;button.textContent='Entrar'}
});

function generateProfessionalAccessCode(){
 const digits=[];
 while(digits.length<6){
  for(const byte of crypto.getRandomValues(new Uint8Array(16))){
   if(byte<250)digits.push(String(byte%10));
   if(digits.length===6)break;
  }
 }
 return digits.join('');
}
async function redeemProfessionalInvite(user,code,name,username){
 if(!/^[0-9]{6}$/.test(code))throw new Error('invalid-invite');
 const inviteHash=await hashText(code);
 return runTransaction(db,async tx=>{
  const inviteRef=doc(db,'convitesProfissionais',inviteHash);
  const userRef=doc(db,'usuarios',user.uid);
  const [inviteSnapshot,userSnapshot]=await Promise.all([tx.get(inviteRef),tx.get(userRef)]);
  const invite=inviteSnapshot.data();
  if(userSnapshot.exists())throw new Error('profile-already-linked');
  if(!invite||invite.status!=='pendente'||invite.expiresAt.toMillis()<=Date.now())throw new Error('invalid-invite');
  const accessRef=doc(db,'acessosProfissionais',invite.professionalId);
  const profile={name,username:username.toLowerCase(),email:normalizeEmail(user.email),recoveryEmail:normalizeEmail(user.email),role:'profissional',activated:true,professionalId:invite.professionalId,professionalName:invite.professionalName,inviteHash,createdAt:serverTimestamp()};
  tx.set(userRef,profile);
  tx.update(inviteRef,{status:'utilizado',usedBy:user.uid,usedAt:serverTimestamp()});
  tx.update(accessRef,{uid:user.uid,email:normalizeEmail(user.email)});
  return profile;
 });
}
registerForm.addEventListener('submit',async event=>{
 event.preventDefault();const data=new FormData(registerForm);const button=registerForm.querySelector('[type="submit"]');const error=document.querySelector('#registerError');const code=codeInputs.map(input=>input.value).join('').toUpperCase();
 error.textContent='';button.disabled=true;button.textContent='Vinculando conta...';registrationInProgress=true;
 let completed=false;
 try{
   const individual=/^[0-9]{6}$/.test(code);
   if(!individual&&await hashText(code)!==accessCodeHash)throw new Error('invalid-code');
   const username=data.get('username').trim();if(internalEmail(username)==='@apflow.local')throw new Error('invalid-username');
   const recoveryEmail=normalizeEmail(data.get('email'));if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recoveryEmail))throw new Error('invalid-recovery-email');
   let credential;
   try{credential=await createUserWithEmailAndPassword(auth,recoveryEmail,`AP:${String(data.get('password'))}`);}
   catch(reason){
    if(!individual||reason.code!=='auth/email-already-in-use')throw reason;
    try{credential=await signInCompatible(recoveryEmail,data.get('password'));}
    catch(signInError){
     if(['auth/invalid-credential','auth/wrong-password'].includes(signInError.code))throw new Error('existing-account-password');
     throw signInError;
    }
   }
   if(individual){
    await redeemProfessionalInvite(credential.user,code,data.get('fullName').trim(),username);
   }else{
    const role=username.toLowerCase()==='admin'?'admin':'equipe';
    await setDoc(doc(db,'usuarios',credential.user.uid),{name:data.get('fullName').trim(),username:username.toLowerCase(),email:recoveryEmail,recoveryEmail,role,createdAt:serverTimestamp()});
   }
   await updateProfile(credential.user,{displayName:data.get('fullName').trim()}).catch(()=>{});
   registerForm.reset();completed=true;showToast(individual?'E-mail vinculado à ficha. Acesso individual ativado.':'Conta criada com sucesso.');
 }catch(reason){
   console.error('Falha ao vincular conta:',reason);
   const messages={'existing-account-password':'Este e-mail já tem uma conta no APFlow. Para vinculá-la, use a senha já cadastrada ou toque em “Esqueceu a senha?”. Para criar uma conta de teste separada, use outro e-mail.','invalid-code':'Código de cadastro incorreto.','invalid-invite':'Código inválido, expirado ou já utilizado.','profile-already-linked':'Este e-mail já possui um perfil. Entre normalmente ou procure a Administração.','invalid-username':'Digite um usuário válido.','invalid-recovery-email':'Digite um e-mail válido.'};
   error.textContent=messages[reason.message]||(reason.code==='permission-denied'?'Vínculo não autorizado. Confira o código, o e-mail e a publicação das regras do Firebase.':firebaseMessage(reason));
   if(auth.currentUser)await signOut(auth).catch(()=>{});
 }finally{
   registrationInProgress=false;button.disabled=false;button.textContent='Criar conta';
   if(completed&&auth.currentUser)await routeAuthenticatedUser(auth.currentUser);
 }
});

switchAuth.addEventListener('click',()=>{const registering=registerForm.classList.toggle('hidden')===false;loginForm.classList.toggle('hidden',registering);document.querySelector('#loginTitle').textContent=registering?'Criar nova conta':'Acesso ao sistema';switchAuth.textContent=registering?'Voltar para o login':'Criar uma nova conta';document.querySelector('#forgotPassword').hidden=false;document.querySelector('#loginError').textContent='';document.querySelector('#registerError').textContent='';setTimeout(()=>registering?registerForm.elements.fullName.focus():loginForm.elements.username.focus(),50)});
document.querySelector('#forgotPassword').addEventListener('click',async()=>{
 const registering=!registerForm.classList.contains('hidden');
 const error=document.querySelector(registering?'#registerError':'#loginError');
 const field=registering?registerForm.elements.email:loginForm.elements.username;
 const identifier=field.value.trim();
 if(!identifier){error.textContent='Digite o e-mail cadastrado antes de recuperar a senha.';field.focus();return}
 if(!identifier.includes('@')){error.textContent='Digite o e-mail cadastrado para receber a recuperação da senha.';field.focus();return}
 const email=normalizeEmail(identifier);
 const button=document.querySelector('#forgotPassword');button.disabled=true;error.textContent='';
 try{await sendPasswordResetEmail(auth,email);error.textContent='Se houver uma conta com este e-mail, você receberá as instruções de recuperação. Depois, use a senha recuperada e o código neste cadastro.';showToast('Solicitação de recuperação enviada. Confira seu e-mail.','success',7000)}
 catch(reason){console.error(reason);error.textContent=reason?.code==='auth/user-not-found'?'Conta não encontrada com este e-mail.':firebaseMessage(reason)}
 finally{button.disabled=false}
});

document.querySelector('#refreshAppButton')?.addEventListener('click',()=>location.reload());
document.querySelector('#logoutButton').addEventListener('click',async()=>{await signOut(auth);location.reload()});

let individualDemoSession=null;
function isIndividualDemoProfile(profile){return profile?.role==='profissional'&&profile.professionalId==='pfH7MGmMNMiQbd52XtNM'&&profile.professionalName==='Dr.Teste'}
function individualProfessionalNames(profile){
 if(isIndividualDemoProfile(profile))return [profile.professionalName];
 return [...new Set((Array.isArray(profile?.professionalNames)?profile.professionalNames:[profile?.professionalName]).filter(name=>typeof name==='string'&&name.trim()))];
}
function createIndividualDemoSession(user,profile,today){
 if(!isIndividualDemoProfile(profile))return null;
 const key='apflow.individualDemo.v1.'+user.uid+'.'+today;
 const session={uid:user.uid,profile,appointments:[],reports:[],evolutions:[],onChange:null};
 session.patients=Array.from({length:12},(_,index)=>({patient:'Paciente Demonstração '+String(index+1).padStart(2,'0'),code:'DEMO'+String(index+1).padStart(3,'0'),patientId:'apflow-demo-patient-'+index,agreement:index%2?'Particular':'Convênio demonstrativo'}));
 function seed(){
  session.appointments=[];session.reports=[];session.evolutions=[];
  for(let offset=-1;offset<=3;offset++){
   const day=new Date(today+'T12:00:00');day.setDate(day.getDate()+offset);const date=dateKey(day);
   const times=['08:00','08:40','09:20','13:00','13:40','14:20'];
   for(let index=0;index<12;index++)session.appointments.push({id:'apflow-demo-appointment-'+date+'-'+index,...session.patients[index],professional:profile.professionalName,date,time:times[Math.floor(index/2)],column:index%4+1,present:index%3===0,demo:true});
   session.appointments.push({id:'apflow-demo-lock-'+date,professional:profile.professionalName,date,time:'10:00',column:2,locked:true,demo:true});
  }
  for(const [index,status] of ['aguardando','aguardando','aguardando','aguardando','confeccao','confeccao','pronto','entregue'].entries()){
   session.reports.push({id:'apflow-demo-report-'+index,...session.patients[index],therapist:profile.professionalName,status,demo:true,purpose:'Demonstração do APFlow',hd:'Exemplo fictício para demonstração.',clinicalItem:'Histórico fictício de demonstração.',clinicalText:'Histórico fictício de demonstração.',eva:String(index%5),treatmentProtocol:'Eletroterapia + Cinesioterapia',sessionCount:10,sessionStart:today,sessionEnd:today,reportDate:today,evolution:'Conteúdo fictício para apresentar o editor de relatórios.',...(status==='entregue'?{deliveredAt:today,deliveredBy:'Demonstração'}:{})});
  }
 }
 session.notify=()=>{try{localStorage.setItem(key,JSON.stringify({appointments:session.appointments,reports:session.reports,evolutions:session.evolutions}))}catch(error){}session.onChange?.()};
 session.reset=()=>{seed();session.notify()};
 session.clear=()=>{session.appointments=[];session.reports=[];session.evolutions=[];session.notify()};
 seed();
 try{
  const saved=JSON.parse(localStorage.getItem(key)||'null');
  if(Array.isArray(saved?.appointments)&&Array.isArray(saved?.reports)&&saved.appointments.every(item=>item.demo===true&&item.professional===profile.professionalName)&&saved.reports.every(item=>item.demo===true&&item.therapist===profile.professionalName)){
   session.appointments=saved.appointments;session.reports=saved.reports;session.evolutions=Array.isArray(saved.evolutions)?saved.evolutions.filter(item=>item.demo===true&&item.professional===profile.professionalName):[];
  }
 }catch(error){}
 return session;
}
function findIndividualDemoReport(id){return individualDemoSession?.uid===auth.currentUser?.uid?individualDemoSession.reports.find(report=>report.id===id&&report.demo===true):null}
function updateIndividualDemoReport(id,payload){
 const report=findIndividualDemoReport(id);if(!report)throw new Error('Relatório demonstrativo não encontrado.');
 const timestampFields=['updatedAt','finalizedAt','startedAt','correctedAt','deliveredAt','archivedAt'];
 const update={...payload};timestampFields.forEach(field=>{if(field in update)update[field]=new Date().toISOString()});
 Object.assign(report,update);individualDemoSession.notify();return {...report};
}
function openIndividualDemoAppointment(session,date,time,column){
 if(session!==individualDemoSession||session.uid!==auth.currentUser?.uid)return;
 const entry=session.appointments.find(item=>item.date===date&&item.time===time&&Number(item.column)===column&&!item.cancelled);
 const dialog=document.createElement('dialog');dialog.className='individual-welcome';
 const heading=document.createElement('h2');heading.textContent='Demonstração — '+time;
 const note=document.createElement('p');note.textContent=entry?.locked?'Horário travado':entry?.patient||'Horário livre';
 dialog.append(heading,note);
 const action=(text,handler)=>{const button=document.createElement('button');button.type='button';button.className='secondary';button.textContent=text;button.onclick=()=>{handler();session.notify();dialog.close()};dialog.append(button)};
 if(entry?.locked)action('Destravar horário',()=>{entry.cancelled=true});
 else if(entry?.patient){
  action(entry.present?'Desfazer confirmação':'Confirmar presença',()=>{entry.present=!entry.present});
  action('Desmarcar paciente',()=>{entry.cancelled=true});
 }else{
  const label=document.createElement('label');label.textContent='Paciente fictício';
  const select=document.createElement('select');
  session.patients.forEach((patient,index)=>{const option=document.createElement('option');option.value=String(index);option.textContent=patient.patient;select.append(option)});
  label.append(select);dialog.append(label);
  action('Salvar agendamento',()=>session.appointments.push({id:'apflow-demo-appointment-'+crypto.randomUUID(),...session.patients[Number(select.value)],professional:session.profile.professionalName,date,time,column,demo:true}));
  action('Travar horário',()=>session.appointments.push({id:'apflow-demo-lock-'+crypto.randomUUID(),professional:session.profile.professionalName,date,time,column,locked:true,demo:true}));
 }
 const close=document.createElement('button');close.type='button';close.className='secondary';close.textContent='Fechar';close.onclick=()=>dialog.close();dialog.append(close);
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});document.body.append(dialog);dialog.showModal();
}
async function openUserAgendaAssignments(uid,user){
 if(!currentUserIsAdmin||!adminFunctionsEnabled)return;
 const dialog=document.createElement('dialog');dialog.className='individual-welcome';
 const heading=document.createElement('h2');heading.textContent='Vincular agendas — '+(user.name||user.username||'Profissional');
 const note=document.createElement('p');note.textContent='Selecione as agendas e setores que esta conta poderá acessar. O acesso será individual.';
 const list=document.createElement('div');list.className='agenda-assignment-options';
 const selectedIds=new Set(user.professionalIds||[user.professionalId].filter(Boolean));
 const selectedNames=new Set(individualProfessionalNames(user));
 const options=therapists.filter(person=>person.active!==false&&(!isIndividualDemoProfile(user)||person.id===user.professionalId));
 options.forEach(person=>{
  const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=person.id;input.checked=selectedIds.has(person.id)||selectedNames.has(person.name);
  if(person.id===user.professionalId){input.checked=true;input.disabled=true}
  const text=document.createElement('span');text.textContent=person.name+' — '+procedureName(person)+(person.id===user.professionalId?' (principal)':'');
  label.append(input,text);list.append(label);
 });
 const error=document.createElement('p');error.setAttribute('role','alert');
 const save=document.createElement('button');save.type='button';save.className='primary';save.textContent='Salvar vínculos';
 save.onclick=async()=>{
  const ids=[...list.querySelectorAll('input:checked')].map(input=>input.value);
  if(!ids.length){error.textContent='Selecione pelo menos uma agenda.';return}
  save.disabled=true;error.textContent='';
  try{
   const chosen=options.filter(person=>ids.includes(person.id));
   const primary=chosen.find(person=>person.id===user.professionalId)||chosen[0];
   const reference=doc(db,'usuarios',uid);
   await runTransaction(db,async tx=>{
    const userSnapshot=await tx.get(reference);const current=userSnapshot.data();
    if(!current||current.professionalId!==user.professionalId)throw new Error('O vínculo foi alterado. Feche e abra novamente.');
    const accessRef=doc(db,'acessosProfissionais',primary.id);
    const [access,...professionalDocs]=await Promise.all([tx.get(accessRef),...chosen.map(person=>tx.get(doc(db,'profissionais',person.id)))]);
    if(access.data()?.uid&&access.data().uid!==uid)throw new Error('A agenda principal já pertence a outra conta.');
    chosen.forEach((person,index)=>{if(!professionalDocs[index].exists())tx.set(doc(db,'profissionais',person.id),{name:person.name,profession:person.profession||procedureName(person),scheduleGroup:procedureName(person),agendaColumns:agendaColumnCount(person),...(person.agendaConfig?{agendaConfig:person.agendaConfig}:{}),active:true})});
    const assignments=chosen.map(person=>({professionalId:person.id,professionalName:person.name,scheduleGroup:procedureName(person),agendaColumns:agendaColumnCount(person),...(person.agendaConfig?{agendaConfig:person.agendaConfig}:{})}));
    tx.update(reference,{role:'profissional',activated:current.activated!==false,professionalId:primary.id,professionalName:primary.name,professionalIds:ids,professionalNames:[...new Set(chosen.map(person=>person.name))],agendaAssignments:assignments,agendaIdsByName:Object.fromEntries(chosen.map(person=>[person.name,person.id])),updatedAt:serverTimestamp()});
    if(!access.data()?.uid)tx.set(accessRef,{uid,email:current.email||''});
   });
   dialog.close();showToast('Agendas vinculadas. O profissional verá os novos vínculos no próximo acesso.');
  }catch(reason){console.error(reason);error.textContent=reason.message||'Não foi possível salvar os vínculos.'}finally{save.disabled=false}
 };
 const close=document.createElement('button');close.type='button';close.className='secondary';close.textContent='Fechar';close.onclick=()=>dialog.close();
 dialog.append(heading,note,list,error,save,close);dialog.addEventListener('close',()=>dialog.remove(),{once:true});document.body.append(dialog);dialog.showModal();
}

function renderIndividualAgendaGrid(root,records,selectedDay,profile,onSelect=null,evaluationRecords=[]){
 if(typeof isListAgenda==='function'&&isListAgenda(profile)){
  renderEvaluationAgenda(root,records,selectedDay,profile,{
   storageNamespace:auth.currentUser?.uid||'individual',evaluationPatients:evaluationRecords,
   canActivate:item=>Boolean((item?.patient&&typeof canOpenPatientEvolution==='function'&&canOpenPatientEvolution(item))||onSelect),
   onActivate:(time,column,item)=>{if(item?.patient&&typeof canOpenPatientEvolution==='function'&&canOpenPatientEvolution(item))showPatientEvolution(item);else onSelect?.(time,column)}
  });return;
 }

 const day=records.filter(item=>item.date===selectedDay&&item.cancelled!==true&&item.locked!==false);
 const defaults=defaultProfessionals.find(person=>(profile.professionalId&&person.id===profile.professionalId)||person.name===profile.professionalName||currentProfessionalName(person.name)===profile.professionalName);
 const columns=agendaColumnCount({agendaColumns:profile.agendaColumns||defaults?.agendaColumns||Math.max(4,...day.map(item=>Number(item.column)||0))});
 const group=profile.scheduleGroup||defaults?.scheduleGroup||'';
 const configured=typeof agendaSlotGroups==='function'?agendaSlotGroups({...defaults,...profile},day):null;
 const periods=configured?Object.keys(configured):group.includes('Manhã')?['manha']:group.includes('Tarde')?['tarde']:['manha','tarde'];
 const hint=document.createElement('p');hint.className='individual-grid-hint';hint.textContent='Deslize para os lados para ver todas as colunas.';
 const grid=document.createElement('div');grid.className='physio-schedule individual-schedule-grid';grid.style.setProperty('--agenda-columns',columns);grid.dataset.columns=String(columns);
 grid.setAttribute('role','region');grid.setAttribute('aria-label','Grade de horários de '+profile.professionalName);grid.tabIndex=0;
 for(const period of periods){
  const divider=document.createElement('h4');divider.className='period-divider';divider.textContent=period==='manha'?'Bloco da manhã':'Bloco da tarde';grid.append(divider);
  const markers=document.createElement('div');markers.className='column-markers';
  for(let column=1;column<=columns;column++){const marker=document.createElement('span');marker.className='column-'+column;marker.textContent=column===columns?'Agenda cinza':'Coluna '+column;markers.append(marker)}
  grid.append(markers);
  const extras=day.map(item=>String(item.time||'')).filter(time=>/^\d{2}:\d{2}$/.test(time)&&(period==='manha'?time<'12:00':time>='12:00'));
  const times=[...new Set([...(configured?.[period]||agendaSlots[period]),...extras])].sort();
  for(const time of times){
   const row=document.createElement('div');row.className='schedule-row';
   for(let column=1;column<=columns;column++){
    const slot=document.createElement('article');slot.className='appointment-slot column-'+column;slot.dataset.time=time;slot.dataset.column=String(column);slot.setAttribute('aria-label',time+' — coluna '+column);
    const timeLabel=document.createElement('strong');timeLabel.className='slot-time';timeLabel.textContent=time;slot.append(timeLabel);
    const entries=day.filter(item=>item.time===time&&Math.min(columns,Math.max(1,Number(item.column)||1))===column);
    if(entries.some(item=>item.locked===true)){
     slot.classList.add('locked');const locked=document.createElement('span');locked.className='slot-empty';locked.textContent='🔒 Horário travado';slot.append(locked);
    }else if(entries.some(item=>item.patient)){
     slot.classList.add('occupied');
     for(const item of entries.filter(item=>item.patient)){
      const name=document.createElement('strong');name.className='patient-name';name.textContent=item.patient;if(typeof markEvaluationPatient==='function')markEvaluationPatient(name,item,evaluationRecords);if(typeof applyPatientRiskColor==='function')applyPatientRiskColor(name,item);
      const detail=document.createElement('small');detail.textContent='Nº '+(item.code||'—')+' • '+(item.agreement||'');
      if(typeof canOpenPatientEvolution==='function'&&canOpenPatientEvolution(item)){name.classList.add('evolution-patient-link');name.tabIndex=0;name.setAttribute('role','button');name.setAttribute('aria-label','Abrir evolução de '+item.patient);name.addEventListener('click',event=>{event.stopPropagation();showPatientEvolution(item)});name.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();showPatientEvolution(item)}})}
      slot.append(name,detail);
     }
     if(entries.some(item=>item.patient&&item.present)){
      const confirmed=document.createElement('span');confirmed.className='patient-actions';confirmed.textContent='✅';confirmed.setAttribute('role','img');confirmed.setAttribute('aria-label','Atendimento confirmado');slot.append(confirmed);
     }
    }else{const empty=document.createElement('span');empty.className='slot-empty';empty.textContent='Horário livre';slot.append(empty)}
    const evolutionEntry=entries.find(item=>item.patient&&typeof canOpenPatientEvolution==='function'&&canOpenPatientEvolution(item));
    const selectSlot=evolutionEntry?()=>showPatientEvolution(evolutionEntry):onSelect?()=>onSelect(time,column):null;
    if(selectSlot){slot.tabIndex=0;slot.setAttribute('role','button');slot.addEventListener('click',selectSlot);slot.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();selectSlot()}})}
    row.append(slot);
   }
   grid.append(row);
  }
 }
 root.append(hint,grid);
}
async function openIndividualAccess(user,profile){
 const panel=document.createElement('dialog');
 panel.style.cssText='width:min(620px,94vw);max-height:90dvh;overflow:auto;padding:20px;border-radius:12px';
 panel.setAttribute('aria-label','Acesso individual');
 const title=document.createElement('h2');title.textContent=profile.activated?'Minha agenda':'Código de primeiro acesso';
 const out=document.createElement('div');out.setAttribute('aria-live','polite');
 const leave=document.createElement('button');leave.type='button';leave.className='secondary';leave.textContent='Sair';
 leave.onclick=()=>signOut(auth).then(()=>location.reload()).catch(()=>out.textContent='Não foi possível sair. Tente novamente.');
 panel.append(title,leave,out);document.body.append(panel);
 panel.addEventListener('cancel',event=>{if(!profile.activated)event.preventDefault()});
 panel.showModal();
 if(!profile.activated){
  const form=document.createElement('form'),label=document.createElement('label'),input=document.createElement('input'),submit=document.createElement('button');
  label.textContent='Código fornecido pela Administração ';input.required=true;input.autocomplete='one-time-code';input.maxLength=6;input.minLength=6;input.inputMode='numeric';input.pattern='[0-9]{6}';label.append(input);
  submit.type='submit';submit.textContent='Ativar acesso';form.append(label,submit);panel.insertBefore(form,out);
  form.onsubmit=async event=>{
   event.preventDefault();submit.disabled=true;
   try{await updateDoc(doc(db,'usuarios',user.uid),{activated:true,activationProof:input.value.trim().toUpperCase()});panel.close();panel.remove();await openIndividualAccess(user,{...profile,activated:true});}
   catch(error){out.textContent='Não foi possível ativar. Confira o código ou peça à Administração um novo.';}
   finally{submit.disabled=false;}
  };
  return;
 }
 currentIndividualProfile={...profile};
 if(!profile.professionalName){out.textContent='Conta sem vínculo. Procure a Administração.';return;}
 document.body.classList.add('individual-session');
 document.querySelector('.user-area strong').textContent=profile.professionalName;
 document.querySelectorAll('.tool[data-view]').forEach(tool=>{tool.hidden=!['agendas','relatorio'].includes(tool.dataset.view)});
 document.querySelectorAll('.admin-only').forEach(element=>element.hidden=true);
 const agendaPage=document.querySelector('[data-page="agendas"]');
 const reportPage=document.querySelector('[data-page="relatorio"]');
 [...agendaPage.children].forEach(child=>child.hidden=true);
 [...reportPage.children].forEach(child=>child.hidden=true);
 out.className='individual-workspace';
 agendaPage.append(out);
 const workspaceTitle=document.createElement('h1');workspaceTitle.textContent='Minha agenda';
 const greeting=document.createElement('p');greeting.setAttribute('role','status');
 const closeWelcome=document.createElement('button');closeWelcome.type='button';closeWelcome.className='primary';closeWelcome.textContent='Fechar';
 closeWelcome.onclick=()=>panel.close();
 const hour=Number(new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',hourCycle:'h23'}).format(new Date()));
 const professionalName=/^dr[.ªº(a)]|^dra\b/i.test(profile.professionalName)?profile.professionalName:'Dr(a). '+profile.professionalName;
 title.textContent=(hour<12?'Bom dia':hour<18?'Boa tarde':'Boa noite')+', '+professionalName+'!';
 panel.className='individual-welcome';
 panel.replaceChildren(title,greeting,closeWelcome);
 switchPage('agendas',false);
 const assignedNames=individualProfessionalNames(profile);
 const liveAgendaProfiles=new Map();
 let selectedAgendaName=profile.professionalName;
 const agendaSelect=document.createElement('select');agendaSelect.setAttribute('aria-label','Agenda ou setor');
 assignedNames.forEach(name=>{const assignment=profile.agendaAssignments?.find(item=>item.professionalName===name);const option=document.createElement('option');option.value=name;option.textContent=name+(assignment?.scheduleGroup?' — '+assignment.scheduleGroup:'');agendaSelect.append(option)});
 agendaSelect.value=selectedAgendaName;
 const todayKey=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const dateLabel=document.createElement('label');dateLabel.textContent='Dia da agenda';
 const date=document.createElement('input');date.type='date';date.value=todayKey();dateLabel.append(date);
 const controls=document.createElement('div');controls.className='individual-day-controls';controls.append(dateLabel);
 if(assignedNames.length>1){const agendaLabel=document.createElement('label');agendaLabel.textContent='Agenda / setor';agendaLabel.append(agendaSelect);controls.prepend(agendaLabel)}
 agendaSelect.addEventListener('change',()=>{selectedAgendaName=agendaSelect.value;renderDay()});
 const agendaOut=document.createElement('section');agendaOut.setAttribute('aria-live','polite');
 const reportOut=document.createElement('section');reportOut.setAttribute('aria-live','polite');
 out.replaceChildren(workspaceTitle,controls,agendaOut);
 reportOut.className='individual-workspace individual-report-workspace';reportPage.append(reportOut);
 let ownAppointments=[],ownReports=[],appointmentError='',reportError='',stops=[];
 let agendaLoaded=false,reportsLoaded=false;
 individualDemoSession=isIndividualDemoProfile(profile)?createIndividualDemoSession(user,profile,todayKey()):null;
 const demoSession=individualDemoSession;
 function renderWelcome(){
  const today=todayKey();
  const scheduled=ownAppointments.filter(item=>item.date===today&&item.patient&&!item.cancelled&&!item.locked);
  const patients=new Set(scheduled.map(item=>item.patientId||(String(item.code||'')!=='0'?item.code:null)||String(item.patient).trim().toLocaleLowerCase('pt-BR'))).size;
  const pending=ownReports.filter(report=>['aguardando','confeccao'].includes(report.status)).length;
  const patientTotal=agendaLoaded?patients:'—',reportTotal=reportsLoaded?pending:'—';
  greeting.textContent='Hoje, dia '+reportBrDate(today)+', você tem '+patientTotal+' pacientes agendados e '+reportTotal+' relatórios a fazer.';
  if(!agendaLoaded||!reportsLoaded)greeting.textContent+=' '+(appointmentError.startsWith('Não foi')||reportError.startsWith('Não foi')?'Não foi possível carregar todos os totais.':'Carregando seus totais…');
 }
 function renderDay(){
  renderWelcome();
  const heading=document.createElement('h3');heading.textContent='Agenda de '+(date.value?reportBrDate(date.value):'—');
  if(typeof disposeEvaluationLists==='function')disposeEvaluationLists(agendaOut);agendaOut.replaceChildren(heading);
  if(!date.value){const message=document.createElement('p');message.textContent='Escolha uma data e toque em Ver agenda.';agendaOut.append(message);return}
  if(appointmentError){const error=document.createElement('p');error.textContent=appointmentError;agendaOut.append(error);return}
  const agendaRecords=assignedNames.length===1?ownAppointments:ownAppointments.filter(item=>item.professional===selectedAgendaName);
  const day=agendaRecords.filter(item=>item.date===date.value&&item.patient&&!item.cancelled&&!item.locked).sort((a,b)=>String(a.time).localeCompare(String(b.time))||Number(a.column)-Number(b.column));
  const summary=document.createElement('p');summary.textContent=day.length+' atendimento(s) nesta data.';agendaOut.append(summary);
  if(!day.length){const empty=document.createElement('p');empty.textContent='Nenhum atendimento agendado para este dia.';agendaOut.append(empty)}
  const assignment=liveAgendaProfiles.get(selectedAgendaName)||profile.agendaAssignments?.find(item=>item.professionalName===selectedAgendaName);
  renderIndividualAgendaGrid(agendaOut,agendaRecords,date.value,{...profile,...assignment,professionalName:selectedAgendaName,agendaConfig:assignment?.agendaConfig||(selectedAgendaName===profile.professionalName?profile.agendaConfig:undefined)},demoSession?(time,column)=>openIndividualDemoAppointment(demoSession,date.value,time,column):null,ownAppointments.filter(item=>item.evaluationPatient||(typeof isEvaluationAgenda==='function'&&isEvaluationAgenda(profile.agendaAssignments?.find(assignment=>assignment.professionalName===item.professional)||{professionalName:item.professional}))));
 }
 function renderOwnReports(){
  renderWelcome();
  const heading=document.createElement('h3');heading.textContent='Meus relatórios';reportOut.replaceChildren(heading);
  if(reportError){const error=document.createElement('p');error.textContent=reportError;reportOut.append(error);return}
  const visible=ownReports.filter(report=>['aguardando','confeccao','pronto','entregue'].includes(report.status));
  if(!visible.length){const empty=document.createElement('p');empty.textContent='Nenhum relatório disponível.';reportOut.append(empty)}
  for(const report of visible){
   const card=document.createElement('article');card.className='individual-agenda-card';
   const name=document.createElement('strong');name.textContent=report.patient||'Paciente';
   const status=document.createElement('p');status.textContent=(labels[report.status]||report.status)+' • Código: '+(report.code||'—');
   const view=document.createElement('button');view.type='button';view.className='secondary';view.textContent=['pronto','entregue'].includes(report.status)?'Ver relatório':'Confeccionar relatório';
   view.onclick=()=>{if(['pronto','entregue'].includes(report.status))openClinicalPreview(report);else openClinicalEditor(report)};
   card.append(name,status,view);
   if(report.status==='entregue'){
    const edit=document.createElement('button');edit.type='button';edit.className='secondary';edit.textContent='Editar relatório';
    edit.onclick=()=>showClinicalEditor(report);card.append(edit);
   }
   reportOut.append(card);
  }
 }
 function button(text,action){const control=document.createElement('button');control.type='button';control.className='secondary';control.textContent=text;control.onclick=action;controls.append(control);return control}
 function changeDay(delta){const selected=date.value?new Date(date.value+'T12:00:00'):new Date();selected.setDate(selected.getDate()+delta);date.value=dateKey(selected);renderDay()}
 button('Anterior',()=>changeDay(-1));button('Hoje',()=>{date.value=todayKey();renderDay()});button('Próximo',()=>changeDay(1));
 const viewAgendaButton=button('Ver agenda',()=>{renderDay();agendaOut.scrollIntoView?.({block:'nearest',behavior:'smooth'})});
 function connect(){
  stops.forEach(stop=>stop());stops=[];
  if(demoSession){
   demoSession.onChange=()=>{ownAppointments=demoSession.appointments;ownReports=demoSession.reports;appointmentError='';reportError='';agendaLoaded=true;reportsLoaded=true;renderDay();renderOwnReports()};
   demoSession.onChange();return;
  }
  if(typeof getDoc==='function')for(const name of assignedNames){
   const assignment=profile.agendaAssignments?.find(item=>item.professionalName===name);
   const id=profile.agendaIdsByName?.[name]||assignment?.professionalId||(name===profile.professionalName?profile.professionalId:null);
   if(id)void getDoc(doc(db,'profissionais',id)).then(snapshot=>{
    if(auth.currentUser?.uid!==user.uid||!out.isConnected||!snapshot.exists())return;
    liveAgendaProfiles.set(name,{...assignment,...snapshot.data(),professionalName:name});renderDay();
   }).catch(error=>console.warn('Configuração da agenda indisponível:',error.code||error.message));
  }
  appointmentError='Carregando agenda…';reportError='Carregando relatórios…';agendaLoaded=false;reportsLoaded=false;renderDay();renderOwnReports();
  const chunks=[];for(let offset=0;offset<assignedNames.length;offset+=10)chunks.push(assignedNames.slice(offset,offset+10));
  const appointmentChunks=new Map(),reportChunks=new Map();
  for(const [index,names] of chunks.entries()){
   stops.push(onSnapshot(query(collection(db,'agendamentos'),where('professional',names.length===1?'==':'in',names.length===1?names[0]:names)),snapshot=>{
    if(auth.currentUser?.uid!==user.uid||!out.isConnected)return;
    appointmentChunks.set(index,snapshot.docs.map(item=>({id:item.id,...item.data()})));ownAppointments=[...appointmentChunks.values()].flat();agendaLoaded=appointmentChunks.size===chunks.length;appointmentError=agendaLoaded?'':'Carregando agenda…';renderDay();
   },error=>{console.error(error);appointmentError='Não foi possível carregar sua agenda. Toque em Atualizar para tentar novamente.';renderDay()}));
   stops.push(onSnapshot(query(collection(db,'relatorios'),where('therapist',names.length===1?'==':'in',names.length===1?names[0]:names)),snapshot=>{
    if(auth.currentUser?.uid!==user.uid||!out.isConnected)return;
    reportChunks.set(index,snapshot.docs.map(item=>({id:item.id,...item.data()})));ownReports=[...reportChunks.values()].flat();reportsLoaded=reportChunks.size===chunks.length;reportError=reportsLoaded?'':'Carregando relatórios…';renderOwnReports();
   },error=>{console.error(error);reportError='Não foi possível carregar seus relatórios. Sua agenda continua disponível.';renderOwnReports()}));
  }
 }

 const refreshAgendaButton=button('Atualizar',connect);
 let demoOptionsDialog=null;
 if(demoSession){
  const banner=document.createElement('button');banner.type='button';banner.className='individual-demo-banner individual-demo-menu';banner.textContent='DEMONSTRAÇÃO — dados fictícios. As alterações ficam somente neste navegador. ▾';banner.setAttribute('aria-haspopup','dialog');banner.setAttribute('aria-expanded','false');
  out.insertBefore(banner,controls);
  const resetDemoButton=button('Reiniciar demonstração',()=>{if(confirm('Recriar os exemplos fictícios desta demonstração?'))demoSession.reset()});
  const clearDemoButton=button('Limpar demonstração',()=>{if(confirm('Limpar somente os dados fictícios desta demonstração?'))demoSession.clear()});
  const demoActions=[viewAgendaButton,refreshAgendaButton,resetDemoButton,clearDemoButton];demoActions.forEach(control=>control.remove());
  banner.onclick=()=>{
   if(demoOptionsDialog?.open)return;
   const dialog=document.createElement('dialog');demoOptionsDialog=dialog;dialog.className='individual-welcome individual-demo-options';dialog.setAttribute('aria-label','Opções de demonstração');
   const heading=document.createElement('h2');heading.textContent='Opções de demonstração';
   const note=document.createElement('p');note.textContent='Estas ações afetam somente os dados fictícios deste navegador.';
   const actions=document.createElement('div');actions.className='individual-demo-actions';actions.append(...demoActions);
   const close=document.createElement('button');close.type='button';close.className='secondary';close.textContent='Fechar';close.onclick=()=>dialog.close();
   dialog.append(heading,note,actions,close);document.body.append(dialog);dialog.addEventListener('close',()=>{banner.setAttribute('aria-expanded','false');dialog.remove();demoOptionsDialog=null;banner.focus()},{once:true});banner.setAttribute('aria-expanded','true');dialog.showModal();
  };
 }
 date.addEventListener('change',renderDay);date.addEventListener('input',renderDay);
 panel.addEventListener('close',()=>{panel.remove();out.scrollIntoView?.({block:'start'})},{once:true});
 const stopAuth=onAuthStateChanged(auth,current=>{if(current?.uid===user.uid)return;stops.forEach(stop=>stop());if(demoSession&&individualDemoSession===demoSession)individualDemoSession=null;demoOptionsDialog?.close();demoOptionsDialog?.remove();stopAuth();panel.remove();if(typeof disposeEvaluationLists==='function')disposeEvaluationLists(out);out.remove();reportOut.remove();document.body.classList.remove('individual-session')});
 connect();

}
async function routeAuthenticatedUser(user){
 if(auth.currentUser?.uid!==user.uid)return false;
 if(authenticatedWorkspaceUid===user.uid){loginScreen.classList.add('hidden');return true;}
 if(authenticatedRoute?.uid===user.uid)return authenticatedRoute.promise;
 const route={uid:user.uid,promise:null};
 authenticatedRoute=route;
 route.promise=(async()=>{
  let stage='profile';
  try{
   const snapshot=await getDoc(doc(db,'usuarios',user.uid));
   if(auth.currentUser?.uid!==user.uid)return false;
   if(!snapshot.exists()){
    showLogin();document.querySelector('#loginError').textContent='Seu login foi aceito, mas o cadastro ainda não foi vinculado. Volte a Criar uma nova conta com o mesmo e-mail, a mesma senha e um código válido.';return false;
   }
   const profile=snapshot.data();stage='workspace';
   if(profile.role==='profissional'){
    currentIndividualProfile=profile;currentUserRole='profissional';currentUserIsAdmin=false;
    loginScreen.classList.add('hidden');
    await openIndividualAccess(user,profile);
   }else await revealApp(user);
   authenticatedWorkspaceUid=user.uid;
   document.querySelector('#loginError').textContent='';
   return true;
  }catch(error){
   console.error('Falha ao abrir acesso autenticado:',stage,error);
   authenticatedWorkspaceUid=null;
   document.querySelectorAll('dialog[aria-label="Acesso individual"]').forEach(dialog=>{if(dialog.open)dialog.close();dialog.remove()});
   showLogin();
   const detail=String(error?.code||error?.name||'erro');
   document.querySelector('#loginError').textContent=stage==='profile'
    ?'Seu login foi aceito, mas não foi possível carregar seu cadastro. Confira a conexão e tente novamente. ('+detail+')'
    :'Seu login foi aceito, mas houve uma falha ao abrir a agenda. Toque em Entrar para tentar novamente. ('+detail+')';
   return false;
  }finally{if(authenticatedRoute===route)authenticatedRoute=null;}
 })();
 return route.promise;
}

onAuthStateChanged(auth,user=>{if(registrationInProgress)return;if(user)void routeAuthenticatedUser(user);else{authenticatedWorkspaceUid=null;clearEvaluationPatientIndex();showLogin()}});

function connectProcedures(){
 onSnapshot(query(collection(db,'procedimentos'),orderBy('name')),snapshot=>{
  treatmentCatalogRecords=snapshot.docs.filter(item=>item.data().kind==='appointment-treatment').map(item=>({id:item.id,...item.data()}));
  const saved=snapshot.docs.filter(item=>item.data().kind!=='appointment-treatment').map(item=>String(item.data().name||'').trim()).filter(Boolean);
  procedures=[...defaultProcedures,...saved.filter(name=>!defaultProcedures.some(base=>base.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR')))];renderProcedures();renderTherapistCounts()
 },error=>{console.error(error);procedures=[...defaultProcedures];renderProcedures();renderTherapistCounts()})
}
let pendingProfessionalReveal=null;
function revealSavedProfessional(){
 if(!pendingProfessionalReveal)return false;
 const row=[...document.querySelectorAll('[data-professional-row]')].find(item=>item.dataset.professionalRow===pendingProfessionalReveal);
 if(!row)return false;
 pendingProfessionalReveal=null;
 row.scrollIntoView({block:'nearest'});
 row.animate?.([{backgroundColor:'#d9eef9'},{backgroundColor:'transparent'}],{duration:2300});
 return true;
}
function isHidroMarcos(person){
 return procedureName(person)==='Hidroterapia'&&/^\s*(?:dr\.?\s+)?marcos\s*$/i.test(person.name);
}
function connectTherapists(){
 onSnapshot(query(collection(db,'profissionais'),orderBy('name')),snapshot=>{const saved=snapshot.docs.map(item=>{const data=item.data();return{id:item.id,...data,name:currentProfessionalName(data.name)}});const savedByName=new Map(saved.map(person=>[person.name.toLowerCase(),person]));const mergedIds=new Set();const defaultsMerged=defaultProfessionals.map(defaultPerson=>{const marcos=defaultPerson.id==='hidro-marcos';const matches=marcos?saved.filter(isHidroMarcos):[];const savedPerson=(marcos?matches.find(person=>person.active!==false&&person.id!=='hidro-marcos'):null)||saved.find(person=>person.id===defaultPerson.id)||matches[0]||savedByName.get(defaultPerson.name.toLowerCase());matches.forEach(person=>mergedIds.add(person.id));if(!savedPerson)return defaultPerson;mergedIds.add(savedPerson.id);return{...defaultPerson,...savedPerson,scheduleGroup:savedPerson.scheduleGroup||defaultPerson.scheduleGroup,agendaColumns:savedPerson.agendaColumns||defaultPerson.agendaColumns,isDefault:false}});therapists=[...defaultsMerged,...saved.filter(person=>!mergedIds.has(person.id))].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));renderTherapists();revealSavedProfessional();render();connectAppointments()},error=>{console.error(error);therapists=[...defaultProfessionals];renderTherapists();showToast('Lista padrão carregada; Firebase indisponível.')});
}
function openAdminAccessDialog(uid,user){
 const form=document.querySelector('#adminAccessForm');form.reset();
 form.elements.targetUid.value=uid;form.elements.account.value=user.name||user.username||uid;form.elements.email.value=user.email||'';
 document.querySelector('#adminAccessError').textContent='';document.querySelector('#adminAccessDialog').showModal();
}
function connectAdminUsers(){
 if(usersConnected)return;usersConnected=true;
 onSnapshot(query(collection(db,'usuarios'),orderBy('name')),snapshot=>{
  const list=document.querySelector('#userRoleList');const userCount=document.querySelector('#adminUserCount');if(userCount)userCount.textContent=`${snapshot.size} ${snapshot.size===1?'usuário cadastrado':'usuários cadastrados'}`;
  list.innerHTML=snapshot.empty?'<p class="empty-mini">Nenhum usuário cadastrado.</p>':'';
  snapshot.docs.forEach(item=>{
   const user=item.data();const row=document.createElement('div');row.className='admin-row';
   row.innerHTML=`<div class="admin-user-identity"><strong>${user.name||user.username}</strong><small>@${user.username}${user.email?` • ${user.email}`:''}</small></div><div class="admin-user-actions"><select aria-label="Cargo de ${user.name||user.username}">${roles.map(role=>`<option value="${role.toLowerCase()}" ${user.role===role.toLowerCase()?'selected':''}>${role}</option>`).join('')}</select><button class="secondary admin-access-button" type="button">Alterar acesso</button></div>`;
   const select=row.querySelector('select');
   select.addEventListener('change',async()=>{const previous=user.role||'equipe';const next=select.value;if(next==='admin'&&previous!=='admin'&&!confirm(`Tornar ${user.name||user.username} administrador? Esta conta terá acesso a todas as configurações do APFlow.`)){select.value=previous;return}select.disabled=true;try{await updateDoc(doc(db,'usuarios',item.id),{role:next,updatedAt:serverTimestamp()});showToast(next==='admin'?'Usuário promovido a administrador.':'Cargo atualizado.')}catch(error){console.error(error);select.value=previous;showToast('Não foi possível atualizar o cargo.')}finally{select.disabled=false}});
   row.querySelector('.admin-access-button').addEventListener('click',()=>openAdminAccessDialog(item.id,user));
   const agendas=document.createElement('button');agendas.type='button';agendas.className='secondary';agendas.textContent='Vincular agendas';agendas.addEventListener('click',()=>openUserAgendaAssignments(item.id,user));row.querySelector('.admin-user-actions').append(agendas);
   list.append(row);
  });
 },error=>{console.error(error);document.querySelector('#userRoleList').innerHTML='<p class="empty-mini">Sem permissão para visualizar usuários.</p>'});
}

const demoPatients=[
 ['Ana Paula Ribeiro','10231','IAMSPE','Fisioterapia'],['Bruno Henrique Lima','10245','Outros','Ortopedia'],['Carla Mendes Silva','10258','IAMSPE','Cinesioterapia'],['Daniel Oliveira Santos','10264','IAMSPE','Reabilitação'],
 ['Eliane Costa Souza','10277','Outros','Pós-operatório'],['Fábio Martins Rocha','10283','IAMSPE','Fisioterapia'],['Gabriela Nunes Alves','10296','IAMSPE','Traumatologia'],['Henrique Ferreira Reis','10302','Outros','Fortalecimento'],
 ['Isabela Moraes Pinto','10315','IAMSPE','Cinesioterapia'],['João Carlos Barros','10329','IAMSPE','Ortopedia'],['Larissa Gomes Freitas','10334','Outros','Reabilitação'],['Marcos Vinícius Dias','10348','IAMSPE','Fisioterapia'],
 ['Natália Rodrigues Melo','10351','IAMSPE','Pós-operatório'],['Otávio Almeida Cruz','10367','Outros','Traumatologia'],['Patrícia Lopes Vieira','10372','IAMSPE','Cinesioterapia'],['Rafael Teixeira Campos','10389','IAMSPE','Fortalecimento'],
 ['Sandra Regina Moura','10395','Outros','Fisioterapia'],['Tiago Cardoso Neves','10407','IAMSPE','Reabilitação'],['Valéria Cristina Prado','10412','IAMSPE','Ortopedia'],['Wesley Araújo Farias','10426','Outros','Cinesioterapia']
];
function demoSlotsFor(person){
 return agendaTimes(person)
}
async function commitBatches(operations){
 for(let start=0;start<operations.length;start+=400){const batch=writeBatch(db);operations.slice(start,start+400).forEach(operation=>operation(batch));await batch.commit()}
}
async function generateDemoSchedule(){
 if(!currentUserIsAdmin||!adminFunctionsEnabled){showToast('Somente o administrador pode acessar esta opção.');return}
 showToast('A demonstração isolada está disponível na conta Dr.Teste. Entre nessa conta para testar, reiniciar ou limpar somente os exemplos fictícios.','info',8000);
}

async function clearAllSchedules(event){
 if(!currentUserIsAdmin||!adminFunctionsEnabled){showToast('Somente o administrador pode limpar as agendas.');return}
 const confirmation=prompt('Esta ação apagará TODAS as agendas e seus históricos. Digite LIMPAR para confirmar:');if(confirmation!=='LIMPAR')return;
 const button=event?.currentTarget||document.querySelector('#clearAllSchedules');button.disabled=true;button.textContent='Limpando...';
 try{const snapshot=await getDocs(collection(db,'agendamentos'));const operations=snapshot.docs.map(item=>batch=>batch.delete(item.ref));await commitBatches(operations);showToast(`${snapshot.size} registros de agenda removidos.`);adminDialog.close();appointments=[];connectAppointments()}catch(error){console.error(error);showToast('Não foi possível limpar as agendas. Confira as permissões.')}finally{button.disabled=false;button.textContent='Limpar sistema'}
}

const adminAccessDialog=document.querySelector('#adminAccessDialog');
document.querySelectorAll('#closeAdminAccess,#cancelAdminAccess').forEach(button=>button.addEventListener('click',()=>adminAccessDialog.close()));
document.querySelector('#adminAccessForm').addEventListener('submit',async event=>{
 event.preventDefault();const form=event.currentTarget;const error=document.querySelector('#adminAccessError');const button=form.querySelector('button[type="submit"]');
 const targetUid=form.elements.targetUid.value;const email=normalizeEmail(form.elements.email.value);const password=form.elements.password.value;error.textContent='';
 if(!email&&!password){error.textContent='Informe um novo e-mail ou uma nova senha.';return}
 if(password&&password.length<4){error.textContent='A senha precisa ter pelo menos 4 caracteres.';return}
 button.disabled=true;const original=button.textContent;button.textContent='Salvando...';
 try{const result=await adminUpdateUserAccess({targetUid,email:email||null,password:password||null});adminAccessDialog.close();showToast(result.data?.message||'Acesso atualizado com sucesso.')}
 catch(reason){console.error(reason);const code=String(reason?.code||'');error.textContent=code.includes('permission-denied')?'Somente administradores podem alterar acessos.':code.includes('not-found')?'Conta não encontrada no Firebase.':code.includes('already-exists')?'Este e-mail já pertence a outra conta.':'Não foi possível alterar o acesso. Verifique se a Cloud Function foi publicada.'}
 finally{button.disabled=false;button.textContent=original}
});

const clinicalStartDialog=document.querySelector('#clinicalStartDialog');
function cancelClinicalStart(){pendingClinicalStart=null;clinicalStartDialog.close()}
document.querySelectorAll('#closeClinicalStart,#cancelClinicalStart').forEach(button=>button.addEventListener('click',cancelClinicalStart));
clinicalStartDialog.addEventListener('cancel',()=>{pendingClinicalStart=null});
async function updateWaitingRequest(id,payload){
 if(findIndividualDemoReport(id)){if(findIndividualDemoReport(id).status!=='aguardando')throw new Error('Solicitação não está mais aguardando.');updateIndividualDemoReport(id,payload);return}
 const reference=doc(db,'relatorios',id);
 await runTransaction(db,async transaction=>{
  const snapshot=await transaction.get(reference);
  if(snapshot.data()?.status!=='aguardando')throw new Error('Solicitação não está mais aguardando.');
  transaction.update(reference,payload);
 });
}
document.querySelector('#cancelRequest').addEventListener('click',async event=>{
 const report=pendingClinicalStart;
 if(!report||!(canEditClinicalReport()||canCreateReportRequest()))return;
 if(!confirm('Cancelar esta solicitação? Ela sairá da fila, mas o registro será preservado.'))return;
 const button=event.currentTarget;
 button.disabled=true;
 try{
  await updateWaitingRequest(report.id,{status:'cancelado',cancelledAt:serverTimestamp(),cancelledBy:auth.currentUser?.uid||'',updatedAt:serverTimestamp()});
  if(pendingClinicalStart?.id===report.id)cancelClinicalStart();
  showToast('Solicitação cancelada.');
 }catch(error){console.error(error);showToast('Não foi possível cancelar. Confira se a solicitação ainda está aguardando.');}
 finally{button.disabled=false;}
});
document.querySelector('#confirmClinicalStart').addEventListener('click',async event=>{
 if(!pendingClinicalStart||!canEditClinicalReport(pendingClinicalStart))return;
 const button=event.currentTarget;button.disabled=true;const original=button.textContent;button.textContent='Iniciando...';
 try{
  const report={...pendingClinicalStart};
  await updateWaitingRequest(report.id,{status:'confeccao',startedAt:serverTimestamp(),startedBy:auth.currentUser?.uid||'',updatedAt:serverTimestamp()});
  report.status='confeccao';pendingClinicalStart=null;clinicalStartDialog.close();showClinicalEditor(report);
 }catch(error){console.error(error);showToast('Não foi possível iniciar a confecção. Atualize a lista e confira o status do pedido.')}
 finally{button.disabled=false;button.textContent=original}
});

const clinicalReportDialog=document.querySelector('#clinicalReportDialog');
document.querySelectorAll('#closeClinicalReport,#cancelClinicalReport').forEach(button=>button.addEventListener('click',()=>clinicalReportDialog.close()));
document.querySelector('#clinicalReportForm').addEventListener('input',updateClinicalFinalizeState);
document.querySelector('#clinicalReportForm').addEventListener('submit',event=>{event.preventDefault();saveClinicalReport(true)});
document.querySelector('#saveClinicalDraft').addEventListener('click',()=>saveClinicalReport(false));
document.querySelector('#openClinicalSuggestions').addEventListener('click',openClinicalSuggestions);
document.querySelector('#closeClinicalSuggestions').addEventListener('click',closeClinicalSuggestions);
document.querySelector('#clinicalSuggestionDialog').addEventListener('cancel',event=>{event.preventDefault();closeClinicalSuggestions()});
document.querySelector('#clinicalSuggestionSearch').addEventListener('input',renderClinicalSuggestions);
document.querySelector('#newClinicalSuggestion').addEventListener('click',()=>toggleClinicalSuggestionForm(true));
document.querySelector('#editClinicalSuggestion').addEventListener('click',()=>{if(selectedClinicalSuggestion)toggleClinicalSuggestionForm(true,selectedClinicalSuggestion)});
document.querySelector('#deleteClinicalSuggestion').addEventListener('click',deleteSelectedClinicalSuggestion);
document.querySelectorAll('#cancelClinicalSuggestionForm,#cancelClinicalSuggestionEdit').forEach(button=>button.addEventListener('click',()=>toggleClinicalSuggestionForm(false)));
document.querySelector('#clinicalSuggestionForm').addEventListener('submit',saveClinicalSuggestion);
document.querySelector('#applyClinicalSuggestion').addEventListener('click',applySelectedClinicalSuggestion);
document.querySelector('#editDeliveredClinicalReport').addEventListener('click',()=>{
 const report=activeClinicalReport;if(!report||!['pronto','entregue'].includes(report.status)||!canEditClinicalReport(report))return;
 document.querySelector('#clinicalPreviewDialog').close();showClinicalEditor(report);
});
document.querySelectorAll('#closeClinicalPreview,#closeClinicalPreviewBottom').forEach(button=>button.addEventListener('click',()=>document.querySelector('#clinicalPreviewDialog').close()));
document.querySelector('#printClinicalReport').addEventListener('click',()=>{
 const dialog=document.querySelector('#clinicalPreviewDialog');const page=dialog.querySelector('.clinical-document');
 document.body.classList.add('clinical-printing');dialog.style.setProperty('box-shadow','none','important');dialog.style.setProperty('border-radius','0','important');page.style.setProperty('box-shadow','none','important');page.style.setProperty('border-radius','0','important');page.style.setProperty('filter','none','important');
 requestAnimationFrame(()=>requestAnimationFrame(()=>window.print()))
});
document.querySelector('#markClinicalDelivered').addEventListener('click',()=>updateReportDelivery('delivered'));
document.querySelector('#archiveClinicalReport').addEventListener('click',()=>updateReportDelivery('archive'));
document.querySelector('#deleteClinicalReport').addEventListener('click',()=>updateReportDelivery('delete'));
window.addEventListener('afterprint',()=>document.body.classList.remove('clinical-printing'));

document.querySelector('#openStartupSetup').addEventListener('click',openStartupSetup);
document.querySelectorAll('#closeStartupSetup,#cancelStartupSetup').forEach(button=>button.addEventListener('click',closeStartupSetup));
document.querySelector('#startupSetupDialog').addEventListener('cancel',event=>{event.preventDefault();closeStartupSetup()});
document.querySelector('#downloadStartupSetup').addEventListener('click',downloadWindowsStartupConfigurator);

const adminDialog=document.querySelector('#adminDialog');
document.querySelector('#adminModeToggle').addEventListener('click',()=>applyAdminPreviewMode(adminFunctionsEnabled));
document.querySelector('#adminPreviewButton').addEventListener('click',()=>applyAdminPreviewMode(adminFunctionsEnabled));
function setAdminTab(tab='professionals'){
 const target=tab==='users'?'users':'professionals';
 document.querySelectorAll('[data-admin-tab]').forEach(button=>{const active=button.dataset.adminTab===target;button.classList.toggle('active',active);button.setAttribute('aria-selected',String(active))});
 document.querySelectorAll('[data-admin-panel]').forEach(panel=>{panel.hidden=panel.dataset.adminPanel!==target});
}
document.querySelectorAll('[data-admin-tab]').forEach(button=>button.addEventListener('click',()=>setAdminTab(button.dataset.adminTab)));
document.querySelectorAll('[data-admin-open]').forEach(button=>button.addEventListener('click',()=>{
 const action=button.dataset.adminOpen;
 if(action==='portals'){switchPage('autorizacoes');showToast('Use “Adicionar portal” para cadastrar um novo acesso.');return}
 setAdminTab(action==='users'||action==='permissions'?'users':'professionals');
 adminDialog.showModal();adminDialog.scrollTop=0;
 if(action==='permissions')showToast('Selecione o cargo desejado para cada usuário.');
}));
document.querySelector('#sidebarAddProfessional').addEventListener('click',()=>{setAdminTab('professionals');adminDialog.showModal()});
document.querySelector('#closeAdmin').addEventListener('click',()=>adminDialog.close());
document.querySelectorAll('#generateDemoSchedule,#generateDemoSchedulePage').forEach(button=>button.addEventListener('click',generateDemoSchedule));
document.querySelectorAll('#clearAllSchedules,#clearAllSchedulesPage').forEach(button=>button.addEventListener('click',clearAllSchedules));
document.querySelector('#procedureForm').addEventListener('submit',async event=>{
 event.preventDefault();const form=event.currentTarget;const name=String(new FormData(form).get('name')||'').trim();const button=form.querySelector('button');if(!name)return;
 if(procedures.some(item=>item.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR'))){showToast('Este procedimento já está cadastrado.');return}
 button.disabled=true;try{await addDoc(collection(db,'procedimentos'),{name,active:true,createdAt:serverTimestamp(),createdBy:auth.currentUser.uid});form.reset();showToast('Procedimento adicionado.')}catch(error){console.error(error);showToast('Não foi possível adicionar o procedimento. Publique as regras atualizadas do Firestore.')}finally{button.disabled=false}
});
document.querySelector('#therapistForm').addEventListener('submit',async event=>{
 event.preventDefault();const form=event.currentTarget;const data=new FormData(form);const name=String(data.get('name')||'').trim();const procedure=String(data.get('procedure')||'').trim();const agendaColumns=agendaColumnCount({agendaColumns:data.get('agendaColumns')});const button=form.querySelector('button[type="submit"]');
 if(!auth.currentUser||!currentUserIsAdmin||!adminFunctionsEnabled){showToast('Entre como administrador e desative o modo usuário comum para cadastrar.');return}
 if(!name||!procedure){showToast('Informe o nome e escolha um procedimento.');return}
 if(/[<>"&]/.test(name)){showToast('O nome contém caracteres inválidos.');return}
 if(therapists.some(item=>item.name.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR'))){showToast('Este profissional já está cadastrado.');return}
 button.disabled=true;try{const created=await addDoc(collection(db,'profissionais'),{name,profession:procedure,scheduleGroup:procedure,agendaColumns,active:true,createdAt:serverTimestamp(),createdBy:auth.currentUser.uid});form.reset();form.elements.agendaColumns.value='4';renderProcedures();pendingProfessionalReveal=created.id;const listed=revealSavedProfessional();showToast(listed?`${name} adicionado a ${procedure}.`:`${name} salvo no Firebase. Aguardando atualização da lista.`)}catch(error){console.error(error);showToast(String(error.code).includes('permission-denied')?'O Firebase bloqueou o cadastro. Confira se a conta tem cargo Admin.':String(error.code).includes('unavailable')?'Firebase indisponível. Tente novamente quando a conexão voltar.':'Não foi possível adicionar o profissional.')}finally{button.disabled=false}
});

let openProfessionalProfile=()=>showToast('Atualize a página para abrir a ficha.');
const professionalProfileDialog=document.querySelector('#professionalProfileDialog');
if(professionalProfileDialog){
 const profileForm=document.querySelector('#professionalProfileForm');
 let profileId=null;
 const inviteButton=document.querySelector('#generateProfessionalInvite');
 const inviteResult=document.querySelector('#professionalInviteResult');
 const clearInvite=()=>{
  inviteResult.hidden=true;
  inviteResult.querySelector('#professionalInviteLink').value='';
  inviteResult.querySelector('#professionalInviteCode').value='';
  inviteResult.querySelector('#professionalInviteMessage').value='';
  inviteResult.querySelector('#shareProfessionalInvite').removeAttribute('href');
 };
 professionalProfileDialog.addEventListener('close',clearInvite);
 inviteResult.querySelector('#copyProfessionalInvite').addEventListener('click',async()=>{
  const field=inviteResult.querySelector('#professionalInviteMessage');
  if(!field.value)return;
  try{
   await navigator.clipboard.writeText(field.value);
   showToast('Mensagem copiada.');
  }catch(error){
   field.focus();field.select();
   showToast('Selecione e copie a mensagem exibida.');
  }
 });
 inviteButton.addEventListener('click',async()=>{
  if(!profileId||!currentUserIsAdmin||!adminFunctionsEnabled)return;
  const target=profileId;
  const person=therapists.find(item=>item.id===target);
  if(!person||person.active===false){showToast('Selecione um profissional ativo.');return;}
  if(!confirm('Gerar código para '+person.name+'? O código anterior deixará de funcionar.'))return;
  clearInvite();inviteButton.disabled=true;
  try{
   const code=generateProfessionalAccessCode();
   const inviteHash=await hashText(code);
   await runTransaction(db,async tx=>{
    const accessRef=doc(db,'acessosProfissionais',target);
    const inviteRef=doc(db,'convitesProfissionais',inviteHash);
    const professionalRef=doc(db,'profissionais',target);
    const [accessSnapshot,inviteSnapshot,professionalSnapshot]=await Promise.all([tx.get(accessRef),tx.get(inviteRef),tx.get(professionalRef)]);
    if(professionalSnapshot.data()?.active===false)throw new Error('Reative o profissional antes de gerar o código.');
    if(accessSnapshot.data()?.uid)throw new Error('Esta ficha já possui uma conta vinculada. Altere o acesso em Usuários e cargos.');
    if(inviteSnapshot.exists())throw new Error('Gere novamente para obter outro código.');
    if(!professionalSnapshot.exists())tx.set(professionalRef,{name:person.name,profession:person.profession||procedureName(person),scheduleGroup:procedureName(person),agendaColumns:agendaColumnCount(person),active:true});
    tx.set(inviteRef,{professionalId:target,professionalName:person.name,status:'pendente',expiresAt:new Date(Date.now()+12*60*60*1000),createdAt:serverTimestamp()});
    tx.set(accessRef,{inviteHash});
   });
   if(!professionalProfileDialog.open||profileId!==target)return;
   const loginUrl=new URL(location.pathname,location.origin).href;
   const message=`USE O SEU CÓDIGO: ${code}\nE CRIE SUA CONTA EM:\n${loginUrl}\n\nCódigo válido por 12 horas. Informe seu e-mail e este código no cadastro para vincular sua conta à ficha do profissional.`;
   inviteResult.querySelector('#professionalInviteLink').value=loginUrl;
   inviteResult.querySelector('#professionalInviteMessage').value=message;
   inviteResult.querySelector('#shareProfessionalInvite').href='https://wa.me/?text='+encodeURIComponent(message);
   inviteResult.querySelector('#professionalInviteCode').value=code;
   inviteResult.querySelector('#professionalInviteStatus').textContent=`Código válido por 12 horas e de uso único. O e-mail será vinculado ao preencher o cadastro.`;
   inviteResult.hidden=false;
  }catch(error){showToast(error.code==='permission-denied'?'Confira se as regras de acesso individual foram publicadas e se a conta é administradora.':error.message||'Não foi possível gerar o código.');}
  finally{inviteButton.disabled=false;}
 });
 const cep=profileForm.elements.zip;
 let professionalCepRequest;
 cep.addEventListener('input',async()=>{
  professionalCepRequest?.abort();
  cep.value=maskCep(cep.value);
  const digits=cep.value.replace(/\D/g,'');
  if(digits.length!==8)return;
  professionalCepRequest=new AbortController();
  const signal=professionalCepRequest.signal;
  const before=['address','district'].map(key=>profileForm.elements[key].value);
  try{
   let result;
   try{result=await lookupCepWithGoogle(digits,signal);if(!result.address||!result.district)throw Error('incomplete');}
   catch(error){if(signal.aborted) return;result=await lookupCepWithViaCep(digits,signal);}
   if(signal.aborted||!professionalProfileDialog.open)return;
   ['address','district'].forEach((key,index)=>{
    if(result[key]&&profileForm.elements[key].value===before[index])profileForm.elements[key].value=result[key];
   });
   if(!result.address)showToast('CEP encontrado. Complete o endereço manualmente.');
  }catch(error){if(!signal.aborted)showToast('Não foi possível buscar o CEP. Preencha o endereço manualmente.');}
 });
 professionalProfileDialog.addEventListener('close',()=>professionalCepRequest?.abort());
 const foldSpecialty=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 profileForm.querySelectorAll('.pp-specialty').forEach(field=>{
  const input=field.querySelector('input'),list=field.querySelector('.pp-options');
  const show=()=>{
   const term=foldSpecialty(input.value);
   const options=[...document.querySelectorAll('#medicalSpecialties option')].filter(option=>foldSpecialty(option.value).includes(term));
   list.replaceChildren(...options.map(option=>{
    const button=document.createElement('button');button.type='button';button.textContent=option.value;
    button.onclick=()=>{input.value=option.value;input.focus();list.hidden=true};
    return button;
   }));
   list.hidden=!options.length;
  };
  input.addEventListener('focus',show);
  input.addEventListener('click',show);
  input.addEventListener('input',show);
  field.addEventListener('focusout',event=>{if(!field.contains(event.relatedTarget))list.hidden=true});
  field.addEventListener('keydown',event=>{
   if(event.key==='Escape'&&!list.hidden){event.preventDefault();input.focus();list.hidden=true;}
   if(event.key==='ArrowDown'&&event.target===input&&!list.hidden){event.preventDefault();list.querySelector('button')?.focus();}
  });
 });
 let privateReady=false, profileLoad=0, savingProfile=false;
 const privateKeys=["birthDate","address","district","zip","phone0","phone1","phone2","phone3","cpf","cbo","newCbo","email1","email2","responsible","specialtyCode","folder","pepSpecialty","notes"];
 const subButtons=[...professionalProfileDialog.querySelectorAll('[data-profile-subsection]')];
 function showSub(index){
  subButtons.forEach((button,i)=>{button.className=i===index?'primary':'secondary';button.setAttribute('aria-pressed',String(i===index))});
  professionalProfileDialog.querySelector('#professionalSubpanel h3').textContent=subButtons[index].textContent;
  professionalProfileDialog.querySelector('#professionalProperties').hidden=index!==0;
  professionalProfileDialog.querySelector('#professionalNotes').hidden=index!==2;
  professionalProfileDialog.querySelector('#professionalSubFuture').hidden=index===0||index===2;
 }
 subButtons.forEach((button,i)=>button.onclick=()=>showSub(i));
 const sections=[...professionalProfileDialog.querySelectorAll('[data-profile-section]')];
 const future=professionalProfileDialog.querySelector('#futureProfessionalProfile');
 function selectProfileSection(index){
  profileForm.hidden=index!==0;
  future.hidden=index===0;
  if(index)future.querySelector('h3').textContent=sections[index].textContent;
  sections.forEach((button,i)=>{button.className=i===index?'primary':'secondary';button.setAttribute('aria-pressed',String(i===index))});
 }
 sections.forEach((button,index)=>button.onclick=()=>selectProfileSection(index));
 professionalProfileDialog.querySelector('#dismissProfessionalProfile')?.addEventListener('click',()=>professionalProfileDialog.close());
 const keys=['name','alias','council','registrationNumber','registrationState','specialty','secondarySpecialty'];
 openProfessionalProfile=async person=>{
  if(!currentUserIsAdmin||!adminFunctionsEnabled||savingProfile)return;
  const request=++profileLoad;
  privateReady=false;
  const message=professionalProfileDialog.querySelector('#professionalPrivateStatus');
  message.hidden=false;message.textContent='Carregando dados restritos…';
  clearInvite();
  profileId=person.id;
  profileForm.reset();
  selectProfileSection(0);
  keys.forEach(key=>profileForm.elements[key].value=person[key]||'');
  profileForm.elements.profileCode.value=person.id;
  showSub(0);
  privateKeys.forEach(key=>profileForm.elements[key].disabled=true);
  professionalProfileDialog.showModal();
  try{
   const snapshot=await getDoc(doc(db,'fichasProfissionais',person.id));
   if(request!==profileLoad||!professionalProfileDialog.open)return;
   const privateData=snapshot.data()||{};
   if(person.alias==null&&!profileForm.elements.alias.value)profileForm.elements.alias.value=privateData.alias||"";
   privateKeys.forEach(key=>{profileForm.elements[key].value=privateData[key]||'';profileForm.elements[key].disabled=false});
   privateReady=true;message.hidden=true;
  }catch(error){
   if(request===profileLoad)message.textContent='Os campos restritos estão indisponíveis. Confira as regras do Firestore.'; 
  }
 };
 document.querySelector('#closeProfessionalProfile').onclick=()=>professionalProfileDialog.close();
 profileForm.addEventListener('submit',async event=>{
  event.preventDefault();
  if(!currentUserIsAdmin||!adminFunctionsEnabled)return;
  const person=therapists.find(item=>item.id===profileId);
  if(!person)return;
  const data=Object.fromEntries(keys.map(key=>[key,profileForm.elements[key].value.trim()]));
  if(!data.name||/[<>"&]/.test(data.name)||therapists.some(p=>p.id!==person.id&&professionalStoredNames(p.name).some(old=>old.toLowerCase()===data.name.toLowerCase()))){showToast('Informe um nome válido que não esteja em uso.');return}
  const button=event.submitter;if(savingProfile)return;savingProfile=true;button.disabled=true;
  try{
   const batch=writeBatch(db);
   batch.set(doc(db,'profissionais',person.id),{profession:person.profession||procedureName(person),scheduleGroup:procedureName(person),agendaColumns:agendaColumnCount(person),...data,previousNames:[...new Set([...(person.previousNames||[]),person.name])],updatedAt:serverTimestamp()},{merge:true});
   if(privateReady)batch.set(doc(db,'fichasProfissionais',person.id),Object.fromEntries(privateKeys.map(key=>[key,profileForm.elements[key].value.trim()])),{merge:true});
   await batch.commit();
   professionalProfileDialog.close();showToast('Ficha salva.');
  }catch(error){console.error(error);showToast('Não foi possível salvar a ficha.');}finally{savingProfile=false;button.disabled=false}
 });
}

updateSelectedDate();renderCalendar();resetAgendaMode();render();switchPage(localStorage.getItem('apflow.activePage')||'inicio',false);


/* Keep the quick-close control above only the most recently opened dialog. */
{
 const dialogs=[...document.querySelectorAll('dialog')];
 const stack=dialogs.filter(dialog=>dialog.open);
 const quick=document.createElement('button');
 quick.type='button';
 quick.textContent='×';
 quick.className='ap-quick-close';
 quick.setAttribute('aria-label','Fechar janela');
 quick.setAttribute('popover','manual');
 const style=document.createElement('style');
 style.textContent='.ap-quick-close{position:fixed;inset:auto;top:50%;right:12px;transform:translateY(-50%);margin:0;width:46px;height:46px;box-sizing:border-box;padding:0;overflow:hidden;display:none;place-items:center;border:1px solid #c7dbe5;border-radius:50%;background:#edf5f9;color:#163b52;box-shadow:0 3px 14px #102b4d44;font:bold 30px/1 system-ui;cursor:pointer}.ap-quick-close:popover-open{display:grid}.ap-quick-close:focus-visible{outline:3px solid #3785ba;outline-offset:2px}.ap-quick-close:hover{background:#d7e9f2}@media print{.ap-quick-close{display:none!important}}';
 document.head.append(style);
 function place(){
  const dialog=stack.at(-1);
  if(!dialog)return;
  const edge=dialog.getBoundingClientRect().right;
  quick.style.right=innerWidth-edge>=64?'12px':Math.max(8,innerWidth-edge+12)+'px';
 }
 function refresh(){
  const dialog=stack.at(-1);
  if(quick.parentElement!==dialog){
   if(quick.matches(':popover-open'))quick.hidePopover();
   if(dialog)dialog.append(quick);else quick.remove();
  }
  if(dialog){place();if(!quick.matches(':popover-open'))quick.showPopover();}
 }
 quick.addEventListener('click',()=>{
  const dialog=stack.at(-1);
  if(!dialog?.open)return;
  if(dialog.id==='patientRecordDialog'){closePatientRecordWithCheck();return;}
  if(typeof dialog.requestClose==='function'){dialog.requestClose();return;}
  if(dialog.dispatchEvent(new Event('cancel',{cancelable:true})))dialog.close();
 });
 if(typeof quick.showPopover==='function'){
  const observer=new MutationObserver(records=>{
   for(const {target:dialog} of records){
    const index=stack.indexOf(dialog);
    if(index!==-1)stack.splice(index,1);
    if(dialog.open)stack.push(dialog);
   }
   refresh();
  });
  dialogs.forEach(dialog=>observer.observe(dialog,{attributes:true,attributeFilter:['open']}));
  window.addEventListener('resize',place);
  refresh();
 }
}

if(location.hash.startsWith('#convite=')){
 history.replaceState(null,'',location.pathname+location.search);
 const notice=document.createElement('p');notice.setAttribute('role','status');notice.textContent='A ativação de convites profissionais ainda não está disponível.';loginForm.before(notice);
}




initializeProfessionalSearch();initializeFloatingLists();
