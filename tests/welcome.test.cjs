const {JSDOM}=require('jsdom');
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const s=fs.readFileSync(process.env.APFLOW_SOURCE||path.join(__dirname,'../script.js'),'utf8');
const html=fs.readFileSync(process.env.APFLOW_HTML||path.join(__dirname,'../index.html'),'utf8');
const dom=new JSDOM(html,{url:'https://example.test'}),{document}=dom.window;
dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true};
dom.window.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new dom.window.Event('close'))};
class FixedDate extends Date{constructor(...args){super(...(args.length?args:['2026-12-16T14:00:00Z']))}}
const listeners=new Map();let stops=0;
const user={uid:'physio',displayName:'Nome de login'},profile={name:'Nome de login',role:'profissional',activated:true,professionalName:'Dra. Teste'};
let editor,selectedPage;
const context=vm.createContext({document,console,Date:FixedDate,isIndividualDemoProfile:()=>false,individualProfessionalNames:p=>[p.professionalName],createIndividualDemoSession:()=>null,individualDemoSession:null,findIndividualDemoReport:()=>null,defaultProfessionals:[],currentProfessionalName:value=>value,agendaColumnCount:person=>Number(person?.agendaColumns)||4,agendaSlots:{manha:['08:00'],tarde:['13:00']},Intl,auth:{currentUser:user},currentIndividualProfile:profile,currentUserRole:'profissional',currentUserIsAdmin:false,adminFunctionsEnabled:false,db:{},labels:{aguardando:'Aguardando',confeccao:'Em confecção',entregue:'Entregue',pronto:'Pronto'},dateKey:date=>date.toISOString().slice(0,10),reportBrDate:value=>value.split('-').reverse().join('/'),collection:(_,name)=>name,where:(...values)=>values,query:(...values)=>values,onSnapshot:(q,ok,fail)=>{assert.equal(q.length,2);listeners.set(q[0],{ok,fail});return()=>stops++},onAuthStateChanged:()=>()=>{},switchPage:page=>{selectedPage=page;document.querySelectorAll('.page-view').forEach(el=>el.hidden=el.dataset.page!==page)},openClinicalPreview(){},openClinicalEditor:r=>editor=r,showClinicalEditor:r=>editor=r,signOut:()=>Promise.resolve(),location:{reload(){}},normalizedRole:()=> 'profissional',setTimeout,clearTimeout});
const start=s.indexOf('async function openIndividualAccess'),end=s.indexOf('\nasync function routeAuthenticatedUser',start);
vm.runInContext(s.slice(s.indexOf('function renderIndividualAgendaGrid'),start),context);
const open=vm.runInContext(s.slice(start,end)+';openIndividualAccess',context);
const snapshot=items=>({docs:items.map((data,index)=>({id:String(index),data:()=>data}))});
(async()=>{
 await open(user,profile);
 const greeting=document.querySelector('.individual-welcome'),agenda=document.querySelector('[data-page="agendas"] .individual-workspace'),reports=document.querySelector('[data-page="relatorio"] .individual-workspace');
 assert.equal(selectedPage,'agendas');assert.ok(agenda);assert.ok(reports);
 assert.match(greeting.textContent,/Bom dia, Dra. Teste/);
 assert.equal(greeting.querySelector('input'),null,'Welcome must not contain agenda date picker');
 listeners.get('agendamentos').ok(snapshot([
  {time:'08:00',patient:'Paciente A',patientId:'a',date:'2026-12-16',code:'001'},
  {time:'08:40',patient:'Paciente A',patientId:'a',date:'2026-12-16',code:'001'},
  {time:'09:20',patient:'Paciente B',patientId:'b',date:'2026-12-16',code:'002'},
  {time:'10:00',patient:'Cancelado',date:'2026-12-16',cancelled:true},
  {time:'10:40',patient:'Outro dia',date:'2026-12-17'}
 ]));
 listeners.get('relatorios').ok(snapshot([
  {patient:'A',status:'aguardando',therapist:'Dra. Teste'},
  {patient:'B',status:'confeccao',therapist:'Dra. Teste'},
  {patient:'C',status:'pronto',therapist:'Dra. Teste'},
  {patient:'D',status:'entregue',therapist:'Dra. Teste'}
 ]));
 assert.match(greeting.textContent,/16\/12\/2026, você tem 2 pacientes agendados e 2 relatórios a fazer/);
 assert.match(agenda.textContent,/Paciente A/);
 assert.equal([...greeting.querySelectorAll('button')].map(b=>b.textContent).join(','),'Fechar');
 greeting.querySelector('button').click();
 assert.equal(document.querySelector('.individual-welcome'),null);
 assert.equal(stops,0,'Closing welcome must keep the agenda subscribed');
 listeners.get('agendamentos').ok(snapshot([{patient:'Atualizado',time:'11:00',date:'2026-12-16'}]));
 assert.match(agenda.textContent,/Atualizado/);
 listeners.get('relatorios').fail(new Error('Simulated report error'));
 assert.match(agenda.textContent,/Atualizado/);
 const date=agenda.querySelector('input');date.value='2026-12-17';date.dispatchEvent(new dom.window.Event('input'));
 assert.match(agenda.textContent,/Nenhum atendimento/);
 console.log('Welcome checks passed: named professional, today-only unique patient count, all pending reports, close button, main-page agenda and ongoing updates.');
})().catch(error=>{console.error(error);process.exitCode=1});
