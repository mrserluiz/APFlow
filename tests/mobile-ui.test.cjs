const {JSDOM}=require('jsdom');
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const s=fs.readFileSync(require('node:path').join(__dirname,'../script.js'),'utf8');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const dom=new JSDOM(html,{url:'https://example.test'});
const {document}=dom.window;
dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true};
dom.window.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new dom.window.Event('close'))};
const listeners=new Map();
const user={uid:'physio',displayName:'Dra. Teste'};
const profile={name:'Teste',role:'profissional',activated:true,professionalName:'Dra. Teste'};
let preview,editor;
const context=vm.createContext({document,console,Date,isIndividualDemoProfile:()=>false,individualProfessionalNames:p=>[p.professionalName],createIndividualDemoSession:()=>null,individualDemoSession:null,findIndividualDemoReport:()=>null,defaultProfessionals:[],currentProfessionalName:value=>value,agendaColumnCount:person=>Number(person?.agendaColumns)||4,agendaSlots:{manha:['08:00'],tarde:['13:00']},Intl,onAuthStateChanged:()=>()=>{},switchPage:()=>{},auth:{currentUser:user},currentIndividualProfile:profile,currentUserRole:'profissional',currentUserIsAdmin:false,adminFunctionsEnabled:false,db:{},labels:{entregue:'Entregue',pronto:'Pronto'},dateKey:()=> '2026-12-11',reportBrDate:value=>value.split('-').reverse().join('/'),collection:(_,name)=>name,where:(...values)=>values,query:(...values)=>values,onSnapshot:(q,ok,fail)=>{assert.equal(q.length,2,'No composite date query');listeners.set(q[0],{ok,fail});return()=>{}},openClinicalPreview:r=>preview=r,openClinicalEditor:r=>editor=r,showClinicalEditor:r=>editor=r,signOut:()=>Promise.resolve(),location:{reload(){}},normalizedRole:()=> 'profissional',setTimeout,clearTimeout});
const start=s.indexOf('async function openIndividualAccess'),end=s.indexOf('\nasync function routeAuthenticatedUser',start);
vm.runInContext(s.slice(s.indexOf('function renderIndividualAgendaGrid'),start),context);
const open=vm.runInContext(s.slice(start,end)+';openIndividualAccess',context);
const snapshot=items=>({docs:items.map((data,index)=>({id:String(index),data:()=>data}))});
(async()=>{
 await open(user,profile);
 const welcome=document.querySelector('.individual-welcome');welcome.querySelector('button').click();
 const panel=document.querySelector('[data-page="agendas"] .individual-workspace');
 const reportsPanel=document.querySelector('[data-page="relatorio"] .individual-workspace');
 panel.querySelector('input[type=date]').value='2026-12-11';
 listeners.get('relatorios').fail(new Error('Simulated report failure'));
 listeners.get('agendamentos').ok(snapshot([{time:'08:00',patient:'Paciente fictício',professional:'Dra. Teste',date:'2026-12-11',code:'001'}]));
 assert.match(panel.textContent,/Paciente fictício/,'Report error must not hide agenda');
 const date=panel.querySelector('input[type=date]');
 date.value='2026-12-12';date.dispatchEvent(new dom.window.Event('input'));
 assert.match(panel.textContent,/Nenhum atendimento/);
 date.value='2026-12-11';[...panel.querySelectorAll('button')].find(b=>b.textContent==='Ver agenda').click();
 assert.match(panel.textContent,/Paciente fictício/);
 listeners.get('relatorios').ok(snapshot([{patient:'Paciente fictício',therapist:'Dra. Teste',status:'entregue'}]));
 [...reportsPanel.querySelectorAll('button')].find(b=>b.textContent==='Editar relatório').click();
 assert.equal(editor.status,'entregue');assert.equal(editor.id,'0');

 const form=document.querySelector('#clinicalReportForm');
 context.activeClinicalReport={id:'report-1',status:'entregue',therapist:'Dra. Teste'};
 Object.assign(context,{
  canEditClinicalReport:()=>true,serverTimestamp:()=>({server:true}),doc:()=>({}),
  showToast:()=>{},updateClinicalFinalizeState:()=>{},
  runTransaction:async(_,action)=>action({
   get:async()=>({data:()=>({status:'entregue',therapist:'Dra. Teste',correctionCount:2})}),
   update:(_,payload)=>context.savedPayload=payload
  })
 });
 for(const [key,value] of Object.entries({reportId:'report-1',patient:'Paciente fictício',hd:'Corrigido',clinicalItem:'Teste',eva:'0',treatmentProtocol:'Eletroterapia',sessionCount:'10',sessionStart:'2026-12-01',sessionEnd:'2026-12-11',evolution:'Teste',reportDate:'2026-12-11'}))form.elements[key].value=value;
 document.querySelector('#finalizeClinicalReport').disabled=false;
 const saveStart=s.indexOf('async function saveClinicalReport'),saveEnd=s.indexOf('\nlet clinicalSuggestions=',saveStart);
 const save=vm.runInContext(s.slice(saveStart,saveEnd)+';saveClinicalReport',context);
 await save(true);
 assert.equal(context.savedPayload.status,'entregue');
 assert.equal(context.savedPayload.correctionCount,3);
 assert.equal(context.savedPayload.correctedBy,'physio');
 assert.equal(context.savedPayload.eva,'0');
 assert.equal('deliveredAt' in context.savedPayload,false);
 assert.equal('finalizedAt' in context.savedPayload,false);

 console.log('Mobile workspace checks passed: isolated loading, date input, explicit view button, delivered report editing.');
})().catch(e=>{console.error(e);process.exitCode=1});
