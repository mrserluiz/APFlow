const {JSDOM}=require('jsdom'),fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const source=fs.readFileSync(process.env.APFLOW_SOURCE||path.join(__dirname,'../script.js'),'utf8');
const dom=new JSDOM('<main></main>'),document=dom.window.document;
const context=vm.createContext({document,defaultProfessionals:[{name:'Dra. Manhã',agendaColumns:5,scheduleGroup:'Cinesio Manhã'}],currentProfessionalName:value=>value});
vm.runInContext(source.match(/const agendaSlots=[^\n]+/)[0],context);
vm.runInContext(source.slice(source.indexOf('function agendaColumnCount'),source.indexOf('function renderTherapists')),context);
vm.runInContext(source.slice(source.indexOf('function renderIndividualAgendaGrid'),source.indexOf('async function openIndividualAccess')),context);
const root=document.querySelector('main');
function render(records,profile={professionalName:'Dr. Teste'}){root.replaceChildren();context.renderIndividualAgendaGrid(root,records,'2026-12-16',profile);return root}
render([]);
assert.equal(root.querySelector('.physio-schedule').dataset.columns,'4');
assert.equal(root.querySelectorAll('.schedule-row').length,15);
assert.equal(root.querySelectorAll('.appointment-slot').length,60,'Empty day must show every slot and column');
assert.match(root.textContent,/Agenda cinza/);assert.match(root.textContent,/08:00/);assert.match(root.textContent,/18:20/);
render([],{professionalName:'Dra. Manhã'});
assert.equal(root.querySelector('.physio-schedule').dataset.columns,'5');
assert.equal(root.querySelectorAll('.schedule-row').length,6);
assert.equal(root.querySelectorAll('.appointment-slot').length,30);
render([
 {date:'2026-12-16',time:'08:00',column:2,patient:'Paciente fictício',code:'001'},
 {date:'2026-12-16',time:'08:40',column:3,locked:true},
 {date:'2026-12-16',time:'08:20',column:1,patient:'Encaixe'},
 {date:'2026-12-16',time:'09:20',column:1,patient:'Cancelado',cancelled:true},
 {date:'2026-12-17',time:'10:00',column:1,patient:'Outro dia'}
]);
assert.match(root.querySelector('[data-time="08:00"][data-column="2"]').textContent,/Paciente fictício/);
assert.match(root.querySelector('[data-time="08:40"][data-column="3"]').textContent,/travado/);
assert.match(root.textContent,/Encaixe/);assert.doesNotMatch(root.textContent,/Cancelado|Outro dia/);
assert.equal(root.querySelectorAll('button').length,0,'Viewing grid must not introduce scheduling write actions');
const opened=[];context.canOpenPatientEvolution=item=>Boolean(item.patient);context.showPatientEvolution=item=>opened.push(item.id);
render([{id:'clinical-1',date:'2026-12-16',time:'08:00',column:1,patient:'Paciente clínico'}]);
const clinicalSlot=root.querySelector('[data-time="08:00"][data-column="1"]');clinicalSlot.click();
clinicalSlot.querySelector('.patient-name').dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
assert.deepEqual(opened,['clinical-1','clinical-1'],'Card and keyboard patient action open the correct chart exactly once');
assert.equal(root.querySelector('[data-time="08:40"][data-column="1"]').getAttribute('role'),null,'Empty real slots stay read-only');
console.log('Individual grid checks passed: 4/5 columns, empty schedules, periods, occupied slots, locks, extra times, cancelled/day filtering and clinical patient click/keyboard routing.');

