const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(process.env.APFLOW_SOURCE||path.join(__dirname,'../script.js'),'utf8');
const start=source.indexOf('let appointmentSelectedPatient=null;');
const end=source.indexOf('function openAppointment(',start);
const body=source.slice(start,end);
function element(){
 return {value:'',hidden:false,children:[],classList:{add(){},remove(){}},append(...items){this.children.push(...items)},replaceChildren(...items){this.children=items},addEventListener(name,fn){this[name]=fn},focus(){},querySelector(){return this.children[0]}};
}
function setup(loader){
 const form={elements:Object.fromEntries(['code','patient','birthDate','agreement','patientId','patientSearch','treatment'].map(name=>[name,element()]))};
 const status=element(),results=element(),dialog={open:true};let reads=0;
 const context=vm.createContext({isEvaluationAgenda:()=>false,therapists:[],appointmentForm:form,appointmentDialog:dialog,db:{},collection:()=>({}),getDocs:async()=>{reads++;return loader()},clearTimeout,console,document:{querySelector:id=>id==='#appointmentPatientResults'?results:status,createElement:element},normalizedLookup:value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()});
 const api=vm.runInContext(body+';({matches:appointmentPatientMatches,find:findAppointmentPatient,invalidate(){appointmentPatientSearchVersion++}})',context);
 return {api,form,status,results,dialog,get reads(){return reads}};
}
const ana={patient:'Ana Júlia Silva',code:'00123',cpf:'123.456.789-09',rg:'12.345.678-X',birthDate:'1988-09-23',agreement:'IAMSPE'};
const maria={patient:'Maria Silva',code:'00888',cpf:'98765432100',rg:'99887766',birthDate:'1988-09-23'};
const snapshot=items=>({docs:items.map((data,index)=>({id:'patient-'+index,data:()=>data}))});
(async()=>{
 const fixture=setup(()=>snapshot([ana,maria]));
 for(const search of ['ana julia','JÚLIA SILVA','00123','12345678909','123.456.789-09','23/09/1988','23091988','1988-09-23','12.345.678-X','12345678x'])assert.equal(fixture.api.matches(ana,search),true,search);
 for(const search of ['','Outro nome','00/00/0000','00000000000'])assert.equal(fixture.api.matches(ana,search),false,search);
 fixture.form.elements.patientSearch.value='23/09/1988';
 assert.equal(await fixture.api.find(),null);
 assert.equal(fixture.results.children.length,2);
 assert.equal(fixture.form.elements.patientId.value,'','Ambiguous birthday must not select a patient');
 fixture.results.children[1].click();
 assert.equal(fixture.form.elements.code.value,'00888','Persist the selected cadastro code');
 assert.equal(fixture.form.elements.patientId.value,'patient-1');
 fixture.form.elements.patientSearch.value='12345678909';
 await fixture.api.find();
 assert.equal(fixture.form.elements.code.value,'00123');
 assert.equal(fixture.form.elements.patientId.value,'patient-0');
 assert.equal(fixture.reads,1,'Reuse directory during this dialog session');
 fixture.form.elements.patientSearch.value='not found';
 await fixture.api.find();
 assert.equal(fixture.form.elements.patientId.value,'','A new unmatched query must clear the previous patient');
 assert.equal(fixture.form.elements.code.value,'');
 let finish;
 const delayed=setup(()=>new Promise(resolve=>{finish=resolve}));
 delayed.form.elements.patientSearch.value='Ana';
 const pending=delayed.api.find();
 delayed.form.elements.patientSearch.value='Maria';delayed.api.invalidate();
 finish(snapshot([ana,maria]));await pending;
 assert.equal(delayed.form.elements.patientId.value,'','Ignore an obsolete search response');
 console.log('Patient search checks passed: five fields, formatting, ambiguity, canonical code, caching and obsolete responses.');
})().catch(error=>{console.error(error);process.exitCode=1});

